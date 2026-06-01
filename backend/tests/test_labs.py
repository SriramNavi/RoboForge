from fastapi.testclient import TestClient

from tests.conftest import auth_headers, razorpay_signature


def unlock_first_course(client: TestClient, headers: dict) -> int:
    course = client.get("/courses", headers=headers).json()[0]
    order_response = client.post("/payments/create-order", json={"course_id": course["id"]}, headers=headers)
    assert order_response.status_code == 200, order_response.text
    order = order_response.json()
    payment_id = "pay_lab_access"
    verify_response = client.post(
        "/payments/verify",
        json={
            "course_id": course["id"],
            "razorpay_order_id": order["order_id"],
            "razorpay_payment_id": payment_id,
            "razorpay_signature": razorpay_signature(order["order_id"], payment_id),
        },
        headers=headers,
    )
    assert verify_response.status_code == 200, verify_response.text
    return course["id"]


def test_fetch_labs_and_single_free_lab(client: TestClient) -> None:
    response = client.get("/labs")
    assert response.status_code == 200
    labs = response.json()
    assert len(labs) == 4
    ik_lab = next(item for item in labs if item["slug"] == "inverse-kinematics-playground")
    assert ik_lab["access_level"] == "FREE"
    assert ik_lab["is_locked"] is True
    assert ik_lab["preview_duration_seconds"] == 180
    assert ik_lab["requires_course_unlock"] is True
    assert ik_lab["allow_guest_preview"] is True
    assert len(ik_lab["challenges"]) >= 3

    detail = client.get("/labs/inverse-kinematics-playground")
    assert detail.status_code == 200
    assert detail.json()["title"] == "2-DOF Inverse Kinematics Playground"


def test_locked_lab_blocks_without_course_access(client: TestClient) -> None:
    public_detail = client.get("/labs/trajectory-tracking")
    assert public_detail.status_code == 200
    assert public_detail.json()["is_locked"] is True

    headers = auth_headers(client)
    progress = client.get("/labs/trajectory-tracking/progress", headers=headers)
    assert progress.status_code == 403

    session = client.get("/labs/trajectory-tracking/session", headers=headers)
    assert session.status_code == 200
    assert session.json()["can_preview"] is True


def test_purchased_user_can_save_and_complete_course_lab(client: TestClient) -> None:
    headers = auth_headers(client)
    unlock_first_course(client, headers)
    progress = client.post(
        "/labs/pid-controller-tuning/progress",
        headers=headers,
        json={
            "progress_percentage": 45,
            "last_state_json": {"kp": 2.2, "ki": 0.1, "kd": 0.4},
            "completed_challenge_ids": [],
        },
    )
    assert progress.status_code == 200, progress.text
    payload = progress.json()
    assert payload["status"] == "in_progress"
    assert payload["progress_percentage"] == 45
    assert payload["last_state_json"]["kp"] == 2.2

    attempt = client.post(
        "/labs/pid-controller-tuning/attempts",
        headers=headers,
        json={
            "input_state_json": {"preset": "well tuned"},
            "result_state_json": {"overshoot": 8.4},
            "score": 92,
        },
    )
    assert attempt.status_code == 201, attempt.text
    assert attempt.json()["score"] == 92

    complete = client.post("/labs/pid-controller-tuning/complete", headers=headers)
    assert complete.status_code == 200
    assert complete.json()["status"] == "completed"
    assert complete.json()["progress_percentage"] == 100


def test_my_lab_progress_summary(client: TestClient) -> None:
    headers = auth_headers(client)
    unlock_first_course(client, headers)
    client.post("/labs/inverse-kinematics-playground/progress", headers=headers, json={"progress_percentage": 30})
    response = client.get("/labs/me/progress", headers=headers)
    assert response.status_code == 200
    rows = response.json()
    assert rows
    assert rows[0]["lab_slug"] == "inverse-kinematics-playground"


def test_admin_can_create_update_and_delete_lab_metadata(client: TestClient) -> None:
    headers = auth_headers(client, "admin@roboforge.in", "Admin@12345")
    created = client.post(
        "/admin/labs",
        headers=headers,
        json={
            "title": "Sensor Noise Lab",
            "slug": "sensor-noise-lab",
            "short_description": "Experiment with noisy sensor readings.",
            "description": "A lightweight lab for beginner sensor filtering concepts.",
            "category": "Sensors",
            "difficulty": "Beginner",
            "access_level": "FREE",
            "estimated_minutes": 15,
            "is_published": True,
            "order_index": 10,
        },
    )
    assert created.status_code == 201, created.text
    lab_id = created.json()["id"]

    updated = client.patch("/admin/labs/" + str(lab_id), headers=headers, json={"is_published": False})
    assert updated.status_code == 200
    assert updated.json()["is_published"] is False

    challenge = client.post(
        f"/admin/labs/{lab_id}/challenges",
        headers=headers,
        json={
            "title": "Change noise level",
            "description": "Raise and lower the simulated noise.",
            "success_criteria_json": {"type": "slider"},
            "order_index": 1,
        },
    )
    assert challenge.status_code == 201, challenge.text

    deleted = client.delete("/admin/labs/" + str(lab_id), headers=headers)
    assert deleted.status_code == 200
    assert deleted.json()["deleted"] is True
