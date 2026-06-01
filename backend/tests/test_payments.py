from app.services.payment_service import verify_razorpay_signature
from tests.conftest import auth_headers, razorpay_signature


def test_payment_signature_function_structure():
    order_id = "order_test"
    payment_id = "pay_test"
    signature = razorpay_signature(order_id, payment_id)
    assert verify_razorpay_signature(order_id, payment_id, signature, "xxxxx") is True
    assert verify_razorpay_signature(order_id, payment_id, "bad-signature", "xxxxx") is False


def test_payment_verify_unlocks_course(client):
    headers = auth_headers(client)
    courses = client.get("/courses", headers=headers).json()
    course = courses[0]
    order_response = client.post("/payments/create-order", json={"course_id": course["id"]}, headers=headers)
    assert order_response.status_code == 200, order_response.text
    order = order_response.json()

    payment_id = "pay_dev_verified"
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

    premium_response = client.get(
        "/courses/build-2dof-robot-arm/lessons/how-robot-arms-move",
        headers=headers,
    )
    assert premium_response.status_code == 200, premium_response.text
    assert premium_response.json()["title"] == "How Robot Arms Move"
