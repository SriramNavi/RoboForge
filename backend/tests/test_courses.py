from tests.conftest import auth_headers


def test_fetch_courses(client):
    response = client.get("/courses")
    assert response.status_code == 200
    courses = response.json()
    assert len(courses) >= 1
    assert courses[0]["slug"] == "build-2dof-robot-arm"


def test_access_free_lesson(client):
    response = client.get("/courses/build-2dof-robot-arm/lessons/what-is-robotics")
    assert response.status_code == 200
    assert response.json()["is_free_preview"] is True


def test_block_premium_lesson_before_purchase(client):
    response = client.get(
        "/courses/build-2dof-robot-arm/lessons/how-robot-arms-move",
        headers=auth_headers(client),
    )
    assert response.status_code == 403
    assert response.json()["detail"]["price_inr"] == 799
