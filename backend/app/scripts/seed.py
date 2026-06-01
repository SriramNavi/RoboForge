from pathlib import Path

from sqlmodel import Session, select

from app.core.database import create_db_and_tables, engine
from app.core.security import hash_password
from app.models.course import Course
from app.models.lab import Lab, LabAccessLevel, LabChallenge, LabDifficulty
from app.models.lesson import Lesson
from app.models.lms import Assignment, Coupon, CouponDiscountType, Quiz, QuizQuestion, QuizQuestionType, SubmissionType
from app.models.module import Module
from app.models.resource import Resource
from app.models.user import User, UserRole


COURSE_SLUG = "build-2dof-robot-arm"


def seed_database(session: Session) -> None:
    create_users(session)
    course = create_course(session)
    create_resources(session, course)
    create_lms_content(session, course)
    create_labs(session, course)


def create_users(session: Session) -> None:
    users = [
        ("RoboForge Admin", "admin@roboforge.in", "Admin@12345", UserRole.ADMIN),
        ("Test Learner", "learner@roboforge.in", "Learner@12345", UserRole.USER),
    ]
    for name, email, password, role in users:
        existing = session.exec(select(User).where(User.email == email)).first()
        if existing:
            continue
        session.add(
            User(
                name=name,
                email=email,
                hashed_password=hash_password(password),
                role=role,
            )
        )
    session.commit()


def create_course(session: Session) -> Course:
    existing = session.exec(select(Course).where(Course.slug == COURSE_SLUG)).first()
    if existing:
        existing.duration_text = "6 modules - 18 lessons - 5 hours"
        session.add(existing)
        session.commit()
        session.refresh(existing)
        return existing

    course = Course(
        title="Build a 2-DOF Robot Arm from Scratch",
        slug=COURSE_SLUG,
        subtitle="A practical beginner course in mechanics, electronics, servo control, and kinematics.",
        description=(
            "Learn robotics by building a complete 2-DOF robot arm from scratch. This course covers "
            "mechanical structure, electronics, servo control, Python basics, forward kinematics, "
            "inverse kinematics, and final project integration."
        ),
        level="Beginner",
        domain="Robotics Fundamentals",
        price_inr=799,
        is_published=True,
        thumbnail_url="/course-arm.jpg",
        duration_text="6 modules - 18 lessons - 5 hours",
    )
    session.add(course)
    session.commit()
    session.refresh(course)

    modules = [
        (
            "Robotics Basics",
            "Understand joints, links, axes, and how a robot arm creates controlled motion.",
            [
                ("What is Robotics?", True),
                ("Degrees of Freedom Explained", True),
                ("How Robot Arms Move", False),
            ],
        ),
        (
            "Mechanical Design",
            "Design the physical arm structure before electronics or code are added.",
            [
                ("Link and Joint Concepts", True),
                ("Designing a Simple 2-DOF Arm", False),
                ("CAD Files and Assembly Workflow", False),
            ],
        ),
        (
            "Electronics",
            "Choose actuators, wire power safely, and understand the control signal path.",
            [
                ("Choosing Motors and Servos", True),
                ("Power Supply and Wiring", False),
                ("Microcontroller Control Logic", False),
            ],
        ),
        (
            "Programming",
            "Send reliable commands from Python and build a simple control interface.",
            [
                ("Python Control Basics", True),
                ("Servo Control Code", False),
                ("Building a Command Interface", False),
            ],
        ),
        (
            "Kinematics",
            "Convert desired positions into joint angles using practical math.",
            [
                ("Forward Kinematics", False),
                ("Inverse Kinematics", False),
                ("Testing Target Coordinates", False),
            ],
        ),
        (
            "Final Integration",
            "Assemble the full robot arm, test repeatability, and debug real hardware behavior.",
            [
                ("Full System Assembly", False),
                ("Debugging Motion Errors", False),
                ("Final Demo and Next Steps", False),
            ],
        ),
    ]

    lesson_counter = 0
    for module_index, (module_title, module_description, lessons) in enumerate(modules, start=1):
        module = Module(
            course_id=course.id,
            title=f"Module {module_index}: {module_title}",
            description=module_description,
            order_index=module_index,
        )
        session.add(module)
        session.commit()
        session.refresh(module)

        for lesson_index, (lesson_title, is_free) in enumerate(lessons, start=1):
            lesson_counter += 1
            lesson = Lesson(
                module_id=module.id,
                course_id=course.id,
                title=lesson_title,
                slug=slugify(lesson_title),
                content=lesson_content(lesson_title, module_title, is_free),
                is_free_preview=is_free,
                order_index=lesson_index,
                estimated_minutes=12 + (lesson_counter % 4) * 4,
            )
            session.add(lesson)
    session.commit()
    return course


def create_resources(session: Session, course: Course) -> None:
    storage_dir = Path("storage").resolve()
    storage_dir.mkdir(parents=True, exist_ok=True)
    resources = [
        ("robot_arm_cad_files.zip", "ZIP", True),
        ("servo_control_code.zip", "ZIP", True),
        ("kinematics_notes.pdf", "PDF", True),
        ("wiring_diagram.pdf", "PDF", False),
    ]
    first_lesson = session.exec(select(Lesson).where(Lesson.course_id == course.id).order_by(Lesson.id)).first()
    for filename, file_type, premium in resources:
        path = storage_dir / filename
        if not path.exists():
            path.write_text(
                f"RoboForge placeholder resource: {filename}\nReplace this file with the production asset.\n",
                encoding="utf-8",
            )
        existing = session.exec(select(Resource).where(Resource.course_id == course.id, Resource.title == filename)).first()
        if existing:
            continue
        session.add(
            Resource(
                course_id=course.id,
                lesson_id=first_lesson.id if filename == "wiring_diagram.pdf" and first_lesson else None,
                title=filename,
                file_url=filename,
                file_type=file_type,
                is_premium=premium,
            )
        )
    session.commit()


def create_lms_content(session: Session, course: Course) -> None:
    existing_quiz = session.exec(select(Quiz).where(Quiz.course_id == course.id, Quiz.title == "Robot Arm Fundamentals Quiz")).first()
    first_module = session.exec(select(Module).where(Module.course_id == course.id).order_by(Module.order_index)).first()
    first_lesson = session.exec(select(Lesson).where(Lesson.course_id == course.id).order_by(Lesson.id)).first()
    if not existing_quiz:
        quiz = Quiz(
            course_id=course.id,
            module_id=first_module.id if first_module else None,
            lesson_id=first_lesson.id if first_lesson else None,
            title="Robot Arm Fundamentals Quiz",
            description="Check your understanding of DOF, servos, wiring, and practical kinematics.",
            passing_score_percentage=70,
            max_attempts=5,
            is_required_for_certificate=True,
        )
        session.add(quiz)
        session.commit()
        session.refresh(quiz)
        questions = [
            ("What does DOF describe in a robot arm?", ["Number of independent motion axes", "Battery capacity", "Wire thickness", "Code file count"], ["Number of independent motion axes"], "DOF counts independent ways the mechanism can move."),
            ("Why should servo power be checked before software debugging?", ["Low power can look like bad code", "It changes Python syntax", "It removes torque needs", "It increases CAD accuracy"], ["Low power can look like bad code"], "A weak supply can cause buzzing, resets, or missed positions."),
            ("Forward kinematics computes what?", ["End-effector position from joint angles", "Password hashes", "Motor brand", "Battery voltage only"], ["End-effector position from joint angles"], "FK maps known joint angles to a tool position."),
            ("Inverse kinematics computes joint angles from a target position.", ["True", "False"], ["True"], "IK maps a desired target position back to joint angles."),
            ("A practical robot build should test one joint at a time.", ["True", "False"], ["True"], "Single-joint tests isolate mechanical, power, and signal issues."),
        ]
        for index, (text, options, answer, explanation) in enumerate(questions, start=1):
            session.add(
                QuizQuestion(
                    quiz_id=quiz.id,
                    question_text=text,
                    question_type=QuizQuestionType.TRUE_FALSE if options == ["True", "False"] else QuizQuestionType.SINGLE_CHOICE,
                    options=options,
                    correct_answer=answer,
                    explanation=explanation,
                    points=1,
                    order_index=index,
                )
            )
        session.commit()

    existing_assignment = session.exec(
        select(Assignment).where(Assignment.course_id == course.id, Assignment.title == "Robot Arm Build Plan")
    ).first()
    if not existing_assignment:
        session.add(
            Assignment(
                course_id=course.id,
                module_id=first_module.id if first_module else None,
                lesson_id=first_lesson.id if first_lesson else None,
                title="Robot Arm Build Plan",
                description="Submit a short plan for your 2-DOF robot arm build.",
                instructions=(
                    "Write 5-8 lines explaining your planned arm structure, servo choice, power supply, "
                    "control approach, and first safety test. A project link is optional."
                ),
                submission_type=SubmissionType.MIXED,
                is_required_for_certificate=True,
            )
        )
        session.commit()

    existing_coupon = session.exec(select(Coupon).where(Coupon.code == "ROBOFORGE100")).first()
    if not existing_coupon:
        session.add(
            Coupon(
                code="ROBOFORGE100",
                description="Early access launch discount",
                discount_type=CouponDiscountType.FIXED,
                discount_value=100,
                max_uses=100,
                is_active=True,
            )
        )
        session.commit()


def create_labs(session: Session, course: Course) -> None:
    labs = [
        {
            "title": "2-DOF Inverse Kinematics Playground",
            "slug": "inverse-kinematics-playground",
            "short_description": "Drag a target and watch a two-link arm solve inverse kinematics live.",
            "description": (
                "Move the target, switch elbow modes, inspect q1/q2, and see how reachability, "
                "workspace limits, and ground constraints shape a practical 2-DOF robot arm."
            ),
            "category": "Kinematics",
            "difficulty": LabDifficulty.BEGINNER,
            "access_level": LabAccessLevel.FREE,
            "linked_course_id": course.id,
            "preview_duration_seconds": 180,
            "requires_course_unlock": True,
            "allow_guest_preview": True,
            "estimated_minutes": 20,
            "is_published": True,
            "order_index": 1,
            "challenges": [
                ("Move three reachable targets", "Move the target to three different reachable positions.", {"type": "interaction_count", "minimum": 3}),
                ("Switch elbow mode", "Compare elbow-up and elbow-down IK solutions.", {"type": "toggle", "key": "elbowMode"}),
                ("Find the workspace boundary", "Move the target to the edge of the reachable workspace.", {"type": "status", "value": "clamped"}),
                ("Explain q1 and q2", "Enable equations and identify both joint angles.", {"type": "toggle", "key": "showEquations"}),
            ],
        },
        {
            "title": "PID Controller Tuning Lab",
            "slug": "pid-controller-tuning",
            "short_description": "Tune Kp, Ki, and Kd while a simulated plant responds to a setpoint.",
            "description": (
                "Adjust PID gains and observe overshoot, settling time, steady-state error, "
                "oscillation, stability, and control effort in a browser-native response graph."
            ),
            "category": "Control Systems",
            "difficulty": LabDifficulty.BEGINNER,
            "access_level": LabAccessLevel.FREE,
            "linked_course_id": course.id,
            "preview_duration_seconds": 180,
            "requires_course_unlock": True,
            "allow_guest_preview": True,
            "estimated_minutes": 25,
            "is_published": True,
            "order_index": 2,
            "challenges": [
                ("Use proportional control", "Tune Kp only and observe overshoot.", {"type": "gain", "key": "kp"}),
                ("Add derivative damping", "Increase Kd to reduce oscillation.", {"type": "gain", "key": "kd"}),
                ("Remove steady-state error", "Use Ki to reduce persistent error.", {"type": "gain", "key": "ki"}),
                ("Settle below threshold", "Reach stable tuning with low settling time.", {"type": "metric", "key": "settlingTime", "max": 4}),
                ("Limit overshoot", "Keep overshoot below 10 percent.", {"type": "metric", "key": "overshoot", "max": 10}),
            ],
        },
        {
            "title": "Trajectory Tracking Lab",
            "slug": "trajectory-tracking",
            "short_description": "Track circles, lines, and lemniscates with a constrained 2-DOF robot arm.",
            "description": (
                "Generate desired paths, follow them with inverse kinematics, compare actual trails, "
                "and inspect tracking error under speed and constraint changes."
            ),
            "category": "Motion Planning",
            "difficulty": LabDifficulty.INTERMEDIATE,
            "access_level": LabAccessLevel.COURSE_LOCKED,
            "linked_course_id": course.id,
            "preview_duration_seconds": 180,
            "requires_course_unlock": True,
            "allow_guest_preview": True,
            "estimated_minutes": 30,
            "is_published": True,
            "order_index": 3,
            "challenges": [
                ("Track a circle", "Run the arm through a circular path.", {"type": "trajectory", "value": "circle"}),
                ("Track a lemniscate", "Switch to the infinity trajectory and observe target motion.", {"type": "trajectory", "value": "lemniscate"}),
                ("Increase tracking error", "Raise speed and watch the error grow.", {"type": "speed", "minimum": 1.2}),
                ("Reduce speed", "Slow the trajectory and compare smoother tracking.", {"type": "speed", "maximum": 0.8}),
                ("Enable constraints", "Turn on constraints and observe feasible motion.", {"type": "toggle", "key": "constraints"}),
            ],
        },
        {
            "title": "Differential Drive Robot Lab",
            "slug": "differential-drive-robot",
            "short_description": "Change wheel speeds and see how a two-wheel mobile robot moves.",
            "description": (
                "Control left and right wheel velocities, adjust wheel base, and understand "
                "linear velocity, angular velocity, curved paths, rotation, and odometry."
            ),
            "category": "Mobile Robotics",
            "difficulty": LabDifficulty.BEGINNER,
            "access_level": LabAccessLevel.FREE,
            "linked_course_id": course.id,
            "preview_duration_seconds": 180,
            "requires_course_unlock": True,
            "allow_guest_preview": True,
            "estimated_minutes": 25,
            "is_published": True,
            "order_index": 4,
            "challenges": [
                ("Move straight", "Set both wheels to the same velocity.", {"type": "wheel_relation", "value": "equal"}),
                ("Rotate in place", "Set wheel speeds equal and opposite.", {"type": "wheel_relation", "value": "opposite"}),
                ("Follow a curve", "Use unequal wheel speeds to create an arc.", {"type": "wheel_relation", "value": "curve"}),
                ("Explain vL equals vR", "Observe why equal wheel speeds create straight motion.", {"type": "concept", "key": "straight"}),
                ("Explain vL equals negative vR", "Observe why opposite wheel speeds create rotation.", {"type": "concept", "key": "rotate"}),
            ],
        },
    ]

    for lab_data in labs:
        challenge_data = lab_data.pop("challenges")
        lab = session.exec(select(Lab).where(Lab.slug == lab_data["slug"])).first()
        if lab:
            for key, value in lab_data.items():
                setattr(lab, key, value)
            session.add(lab)
            session.commit()
            session.refresh(lab)
        else:
            lab = Lab(**lab_data)
            session.add(lab)
            session.commit()
            session.refresh(lab)

        for index, (title, description, criteria) in enumerate(challenge_data, start=1):
            existing = session.exec(
                select(LabChallenge).where(LabChallenge.lab_id == lab.id, LabChallenge.title == title)
            ).first()
            if existing:
                existing.description = description
                existing.success_criteria_json = criteria
                existing.order_index = index
                session.add(existing)
                continue
            session.add(
                LabChallenge(
                    lab_id=lab.id,
                    title=title,
                    description=description,
                    success_criteria_json=criteria,
                    order_index=index,
                )
            )
    session.commit()


def slugify(value: str) -> str:
    return (
        value.lower()
        .replace("+", "plus")
        .replace("2-dof", "2dof")
        .replace("/", "-")
        .replace(" ", "-")
        .replace("?", "")
    )


def lesson_content(title: str, module_title: str, is_free: bool) -> str:
    access_note = "This preview lesson gives you a real foundation before you unlock the full build." if is_free else "This premium lesson turns the concept into build-ready engineering work."
    return f"""# {title}

{access_note}

Before writing code, understand what the joint physically does. A robot joint is not just a number in software. It is a physical axis that rotates, consumes power, has torque limits, and creates motion error.

## What you will learn

- How this topic fits into the {module_title.lower()} stage of the robot arm build.
- Which practical decisions affect the final movement quality.
- How to avoid beginner mistakes that make a robot unreliable even when the code looks correct.

## Practical build notes

Start with one joint at a time. Mount the servo securely, command small angle changes, and listen for strain. If the arm buzzes, stalls, or overshoots, stop and inspect power, load, and linkage friction before changing software.

```python
# Minimal control mindset: command, observe, adjust.
target_angle = 45
print(f"Move joint to {{target_angle}} degrees, then verify the real arm position.")
```

## Engineering checkpoint

- Can you explain what physical part moves?
- Can you identify the power path and signal path?
- Can you predict what happens if the load increases?
- Can you test the behavior safely before running a full sequence?

Robotics becomes easier when every software command is connected to a real mechanical consequence.
"""


def main() -> None:
    create_db_and_tables()
    with Session(engine) as session:
        seed_database(session)
    print("Seed complete: RoboForge users, course, lessons, and resources are ready.")


if __name__ == "__main__":
    main()
