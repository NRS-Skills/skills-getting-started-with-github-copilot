def test_root_redirects_to_static_index(client):
    # Arrange
    expected_location = "/static/index.html"

    # Act
    response = client.get("/", follow_redirects=False)

    # Assert
    assert response.status_code == 307
    assert response.headers["location"] == expected_location


def test_root_redirect_serves_index_page(client):
    # Arrange
    expected_title = "Mergington High School Activities"

    # Act
    response = client.get("/")

    # Assert
    assert response.status_code == 200
    assert expected_title in response.text


def test_get_activities_returns_activity_details(client):
    # Arrange
    required_fields = {
        "description",
        "schedule",
        "max_participants",
        "participants",
    }

    # Act
    response = client.get("/activities")

    # Assert
    assert response.status_code == 200
    activities = response.json()
    assert "Chess Club" in activities
    assert "Science Club" in activities
    assert all(required_fields == set(details) for details in activities.values())
