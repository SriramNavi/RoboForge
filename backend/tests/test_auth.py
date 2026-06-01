def test_register_user(client):
    response = client.post(
        "/auth/register",
        json={"name": "New Learner", "email": "new@roboforge.in", "password": "StrongPass123"},
    )
    assert response.status_code == 200
    body = response.json()
    assert body["access_token"]
    assert body["user"]["email"] == "new@roboforge.in"
    assert body["user"]["role"] == "USER"


def test_login_user(client):
    response = client.post(
        "/auth/login",
        json={"email": "learner@roboforge.in", "password": "Learner@12345"},
    )
    assert response.status_code == 200
    assert response.json()["user"]["name"] == "Test Learner"
