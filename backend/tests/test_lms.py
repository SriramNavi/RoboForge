from tests.conftest import auth_headers, razorpay_signature


def unlock_course(client, headers):
    course = client.get("/courses", headers=headers).json()[0]
    order = client.post("/payments/create-order", json={"course_id": course["id"]}, headers=headers).json()
    payment_id = "pay_lms_verified"
    response = client.post(
        "/payments/verify",
        json={
            "course_id": course["id"],
            "razorpay_order_id": order["order_id"],
            "razorpay_payment_id": payment_id,
            "razorpay_signature": razorpay_signature(order["order_id"], payment_id),
        },
        headers=headers,
    )
    assert response.status_code == 200, response.text
    return course


def test_admin_route_blocked_for_student(client):
    response = client.get("/admin/stats", headers=auth_headers(client))
    assert response.status_code == 403


def test_course_progress_completion(client):
    headers = auth_headers(client)
    course = unlock_course(client, headers)
    detail = client.get(f"/courses/{course['slug']}", headers=headers).json()
    first_lesson = detail["modules"][0]["lessons"][0]
    response = client.post(f"/progress/lessons/{first_lesson['id']}/complete", headers=headers)
    assert response.status_code == 200, response.text
    progress = client.get(f"/progress/courses/{course['id']}", headers=headers).json()
    assert progress["completed_lessons"] >= 1


def test_certificate_not_generated_before_completion(client):
    headers = auth_headers(client)
    course = unlock_course(client, headers)
    response = client.post(f"/certificates/generate/{course['id']}", headers=headers)
    assert response.status_code == 400


def test_certificate_generated_after_completion_and_verified(client):
    headers = auth_headers(client)
    admin_headers = auth_headers(client, "admin@roboforge.in", "Admin@12345")
    course = unlock_course(client, headers)
    detail = client.get(f"/courses/{course['slug']}", headers=headers).json()
    for module in detail["modules"]:
        for lesson in module["lessons"]:
            response = client.post(f"/progress/lessons/{lesson['id']}/complete", headers=headers)
            assert response.status_code == 200, response.text

    quiz = client.get(f"/courses/{course['id']}/quizzes", headers=headers).json()[0]
    answers = {str(question["id"]): question["options"][0] for question in quiz["questions"]}
    quiz_response = client.post(f"/quizzes/{quiz['id']}/submit", json={"answers": answers}, headers=headers)
    assert quiz_response.status_code == 200, quiz_response.text
    assert quiz_response.json()["passed"] is True

    assignment = client.get(f"/courses/{course['id']}/assignments", headers=headers).json()[0]
    submission = client.post(
        f"/assignments/{assignment['id']}/submit",
        json={"text_answer": "I will test one joint at a time and verify power before code.", "link_url": "https://example.com/build-plan"},
        headers=headers,
    )
    assert submission.status_code == 200, submission.text
    review = client.patch(
        f"/admin/assignment-submissions/{submission.json()['id']}",
        json={"status": "APPROVED", "admin_feedback": "Clear build plan."},
        headers=admin_headers,
    )
    assert review.status_code == 200, review.text

    certificate = client.post(f"/certificates/generate/{course['id']}", headers=headers)
    assert certificate.status_code == 200, certificate.text
    uid = certificate.json()["certificate_uid"]
    verification = client.get(f"/certificates/verify/{uid}")
    assert verification.status_code == 200, verification.text
    assert verification.json()["certificate_uid"] == uid
