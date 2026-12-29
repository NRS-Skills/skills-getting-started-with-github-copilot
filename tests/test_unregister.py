def test_unregister_removes_existing_participant(client):
    # Arrange
    activity_name = "Chess Club"
    email = "michael@mergington.edu"

    # Act
    response = client.delete(
        f"/activities/{activity_name}/unregister",
        params={"email": email},
    )
    activities_response = client.get("/activities")

    # Assert
    assert response.status_code == 200
    assert response.json() == {
        "message": f"Unregistered {email} from {activity_name}"
    }
    participants = activities_response.json()[activity_name]["participants"]
    assert email not in participants


def test_unregister_rejects_unknown_activity_without_changing_participants(client):
    # Arrange
    email = "michael@mergington.edu"
    before_response = client.get("/activities")
    before_activities = before_response.json()

    # Act
    response = client.delete(
        "/activities/Unknown Club/unregister",
        params={"email": email},
    )
    after_response = client.get("/activities")

    # Assert
    assert response.status_code == 404
    assert response.json() == {"detail": "Activity not found"}
    assert after_response.json() == before_activities


def test_unregister_rejects_participant_not_registered(client):
    # Arrange
    activity_name = "Chess Club"
    email = "not.registered@mergington.edu"
    before_response = client.get("/activities")
    before_activities = before_response.json()

    # Act
    response = client.delete(
        f"/activities/{activity_name}/unregister",
        params={"email": email},
    )
    after_response = client.get("/activities")

    # Assert
    assert response.status_code == 404
    assert response.json() == {"detail": "Student not registered"}
    assert after_response.json() == before_activities


def test_unregister_rejects_repeated_removal(client):
    # Arrange
    activity_name = "Chess Club"
    email = "michael@mergington.edu"
    request = {
        "url": f"/activities/{activity_name}/unregister",
        "params": {"email": email},
    }

    # Act
    first_response = client.delete(request["url"], params=request["params"])
    repeated_response = client.delete(request["url"], params=request["params"])

    # Assert
    assert first_response.status_code == 200
    assert repeated_response.status_code == 404
    assert repeated_response.json() == {"detail": "Student not registered"}


def test_unregister_requires_email_query_parameter(client):
    # Arrange
    activity_name = "Chess Club"

    # Act
    response = client.delete(f"/activities/{activity_name}/unregister")

    # Assert
    assert response.status_code == 422
    assert response.json()["detail"][0]["loc"] == ["query", "email"]
