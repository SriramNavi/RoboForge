from datetime import UTC, datetime
from hashlib import sha256
from pathlib import Path
from uuid import uuid4

from fastapi import HTTPException, status
from sqlmodel import Session, func, select

from app.core.config import get_settings
from app.models.course import Course
from app.models.lesson import Lesson
from app.models.lms import (
    Assignment,
    AssignmentStatus,
    AssignmentSubmission,
    Certificate,
    Coupon,
    Enrollment,
    EnrollmentStatus,
    Notification,
    NotificationType,
    Quiz,
    QuizAttempt,
)
from app.models.progress import Progress
from app.models.purchase import Purchase, PurchaseStatus
from app.models.user import User


def ensure_enrollment(session: Session, user_id: int, course_id: int) -> Enrollment:
    enrollment = session.exec(
        select(Enrollment).where(Enrollment.user_id == user_id, Enrollment.course_id == course_id)
    ).first()
    if enrollment:
        if enrollment.status == EnrollmentStatus.CANCELLED:
            enrollment.status = EnrollmentStatus.ACTIVE
            session.add(enrollment)
            session.commit()
            session.refresh(enrollment)
        return enrollment

    enrollment = Enrollment(user_id=user_id, course_id=course_id)
    session.add(enrollment)
    session.commit()
    session.refresh(enrollment)
    return enrollment


def update_enrollment_progress(session: Session, user_id: int, course_id: int) -> Enrollment | None:
    enrollment = session.exec(
        select(Enrollment).where(Enrollment.user_id == user_id, Enrollment.course_id == course_id)
    ).first()
    if not enrollment:
        return None
    total = session.exec(select(func.count(Lesson.id)).where(Lesson.course_id == course_id)).one()
    completed = session.exec(
        select(func.count(Progress.id)).where(
            Progress.user_id == user_id,
            Progress.course_id == course_id,
            Progress.completed == True,  # noqa: E712
        )
    ).one()
    enrollment.progress_percentage = round((completed / total) * 100) if total else 0
    if total and completed >= total:
        enrollment.status = EnrollmentStatus.COMPLETED
        enrollment.completed_at = enrollment.completed_at or datetime.now(UTC)
    session.add(enrollment)
    session.commit()
    session.refresh(enrollment)
    return enrollment


def notify(session: Session, user_id: int, title: str, message: str, type_: NotificationType = NotificationType.INFO) -> None:
    session.add(Notification(user_id=user_id, title=title, message=message, type=type_))
    session.commit()


def validate_coupon(session: Session, coupon_code: str | None, course: Course) -> tuple[Coupon | None, int, int, str]:
    original = course.price_inr
    if not coupon_code:
        return None, 0, original, "No coupon applied"
    coupon = session.exec(select(Coupon).where(Coupon.code == coupon_code.upper())).first()
    now = datetime.now(UTC)
    if not coupon or not coupon.is_active:
        return None, 0, original, "Coupon is invalid"
    if coupon.starts_at and coupon.starts_at > now:
        return None, 0, original, "Coupon is not active yet"
    if coupon.expires_at and coupon.expires_at < now:
        return None, 0, original, "Coupon has expired"
    if coupon.max_uses is not None and coupon.used_count >= coupon.max_uses:
        return None, 0, original, "Coupon usage limit reached"
    if coupon.discount_type.value == "PERCENTAGE":
        discount = round(original * coupon.discount_value / 100)
    else:
        discount = coupon.discount_value
    discount = max(0, min(discount, original))
    return coupon, discount, original - discount, "Coupon applied"


def certificate_eligibility(session: Session, user: User, course: Course) -> dict:
    total_lessons = session.exec(select(func.count(Lesson.id)).where(Lesson.course_id == course.id)).one()
    completed_lessons = session.exec(
        select(func.count(Progress.id)).where(
            Progress.user_id == user.id,
            Progress.course_id == course.id,
            Progress.completed == True,  # noqa: E712
        )
    ).one()
    completion_percentage = round((completed_lessons / total_lessons) * 100) if total_lessons else 0

    required_quizzes = session.exec(
        select(Quiz).where(Quiz.course_id == course.id, Quiz.is_required_for_certificate == True)  # noqa: E712
    ).all()
    required_quizzes_passed = True
    for quiz in required_quizzes:
        passed = session.exec(
            select(QuizAttempt).where(
                QuizAttempt.quiz_id == quiz.id,
                QuizAttempt.user_id == user.id,
                QuizAttempt.passed == True,  # noqa: E712
            )
        ).first()
        if not passed:
            required_quizzes_passed = False
            break

    required_assignments = session.exec(
        select(Assignment).where(Assignment.course_id == course.id, Assignment.is_required_for_certificate == True)  # noqa: E712
    ).all()
    required_assignments_approved = True
    for assignment in required_assignments:
        approved = session.exec(
            select(AssignmentSubmission).where(
                AssignmentSubmission.assignment_id == assignment.id,
                AssignmentSubmission.user_id == user.id,
                AssignmentSubmission.status == AssignmentStatus.APPROVED,
            )
        ).first()
        if not approved:
            required_assignments_approved = False
            break

    purchase_or_free = course.price_inr <= 0 or session.exec(
        select(Purchase).where(
            Purchase.user_id == user.id,
            Purchase.course_id == course.id,
            Purchase.status == PurchaseStatus.SUCCESS,
        )
    ).first() is not None

    reasons: list[str] = []
    if not purchase_or_free:
        reasons.append("Course must be purchased or free-enrolled.")
    if completion_percentage < 100:
        reasons.append("Complete all required lessons.")
    if not required_quizzes_passed:
        reasons.append("Pass all required quizzes.")
    if not required_assignments_approved:
        reasons.append("Submit and get approval for required assignments.")
    certificate_enabled = True
    return {
        "eligible": purchase_or_free and completion_percentage >= 100 and required_quizzes_passed and required_assignments_approved and certificate_enabled,
        "course_id": course.id,
        "course_title": course.title,
        "completion_percentage": completion_percentage,
        "completed_lessons": completed_lessons,
        "total_lessons": total_lessons,
        "required_quizzes_passed": required_quizzes_passed,
        "required_assignments_approved": required_assignments_approved,
        "certificate_enabled": certificate_enabled,
        "reasons": reasons,
    }


def generate_certificate(session: Session, user: User, course: Course) -> Certificate:
    existing = session.exec(
        select(Certificate).where(Certificate.user_id == user.id, Certificate.course_id == course.id)
    ).first()
    if existing:
        return existing

    eligibility = certificate_eligibility(session, user, course)
    if not eligibility["eligible"]:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=eligibility)

    uid = f"RF-{course.id}-{user.id}-{uuid4().hex[:10].upper()}"
    verification_hash = sha256(f"{uid}:{user.id}:{course.id}:{get_settings().jwt_secret}".encode()).hexdigest()
    certificate = Certificate(
        certificate_uid=uid,
        user_id=user.id,
        course_id=course.id,
        user_name_snapshot=user.name,
        course_title_snapshot=course.title,
        completion_percentage=eligibility["completion_percentage"],
        verification_hash=verification_hash,
    )
    session.add(certificate)
    session.commit()
    session.refresh(certificate)
    certificate.certificate_pdf_url = write_certificate_pdf(certificate)
    session.add(certificate)
    session.commit()
    session.refresh(certificate)
    notify(
        session,
        user.id,
        "Certificate issued",
        f"Your certificate for {course.title} is ready.",
        NotificationType.CERTIFICATE,
    )
    return certificate


def write_certificate_pdf(certificate: Certificate) -> str:
    settings = get_settings()
    storage_root = Path(settings.local_storage_root)
    cert_dir = storage_root / "certificates"
    cert_dir.mkdir(parents=True, exist_ok=True)
    path = cert_dir / f"{certificate.certificate_uid}.pdf"

    try:
        from reportlab.lib.colors import HexColor, white
        from reportlab.lib.pagesizes import landscape, letter
        from reportlab.pdfgen import canvas

        c = canvas.Canvas(str(path), pagesize=landscape(letter))
        width, height = landscape(letter)
        c.setFillColor(HexColor("#070A12"))
        c.rect(0, 0, width, height, fill=1, stroke=0)
        c.setStrokeColor(HexColor("#F59E0B"))
        c.setLineWidth(2)
        c.rect(36, 36, width - 72, height - 72, fill=0, stroke=1)
        c.setFillColor(HexColor("#F59E0B"))
        c.setFont("Helvetica-Bold", 28)
        c.drawCentredString(width / 2, height - 105, "RoboForge")
        c.setFillColor(white)
        c.setFont("Helvetica-Bold", 34)
        c.drawCentredString(width / 2, height - 170, "Certificate of Completion")
        c.setFont("Helvetica", 15)
        c.drawCentredString(width / 2, height - 215, "This certifies that")
        c.setFillColor(HexColor("#FDE68A"))
        c.setFont("Helvetica-Bold", 30)
        c.drawCentredString(width / 2, height - 260, certificate.user_name_snapshot)
        c.setFillColor(white)
        c.setFont("Helvetica", 15)
        c.drawCentredString(width / 2, height - 300, "completed")
        c.setFont("Helvetica-Bold", 22)
        c.drawCentredString(width / 2, height - 335, certificate.course_title_snapshot)
        c.setFont("Helvetica", 11)
        c.drawString(62, 64, f"Certificate ID: {certificate.certificate_uid}")
        c.drawRightString(width - 62, 64, "Signature: RoboForge Instructor")
        c.showPage()
        c.save()
    except Exception:
        # Fallback keeps the endpoint functional in minimal dev environments.
        path.write_bytes(
            (
                "%PDF-1.4\n"
                "1 0 obj << /Type /Catalog /Pages 2 0 R >> endobj\n"
                "2 0 obj << /Type /Pages /Kids [3 0 R] /Count 1 >> endobj\n"
                "3 0 obj << /Type /Page /Parent 2 0 R /MediaBox [0 0 792 612] /Contents 4 0 R >> endobj\n"
                "4 0 obj << /Length 96 >> stream\n"
                "BT /F1 24 Tf 72 520 Td (RoboForge Certificate of Completion) Tj ET\n"
                "endstream endobj\n"
                "xref\n0 5\n0000000000 65535 f \ntrailer << /Root 1 0 R /Size 5 >>\nstartxref\n0\n%%EOF"
            ).encode()
        )
    return f"certificates/{certificate.certificate_uid}.pdf"
