import pytest
from fastapi.testclient import TestClient

LOGOUT = "/api/v1/auth/logout"


@pytest.mark.parametrize(
    "headers",
    [
        {"Sec-Fetch-Site": "cross-site"},
        # Older browsers only send the address of the page.
        {"Origin": "https://other.example"},
    ],
)
def test_other_website_is_refused(headers: dict[str, str], client: TestClient) -> None:
    response = client.post(LOGOUT, headers=headers)
    assert response.status_code == 403
    assert response.json() == {"detail": "other_website"}


@pytest.mark.parametrize(
    "headers", [{"Sec-Fetch-Site": "same-origin"}, {"Origin": "https://testserver"}]
)
def test_our_own_page_is_accepted(headers: dict[str, str], client: TestClient) -> None:
    assert client.post(LOGOUT, headers=headers).status_code == 204


def test_link_from_another_website_works(client: TestClient) -> None:
    # 401 rather than 403: the request reached the route.
    assert client.get("/api/v1/me", headers={"Sec-Fetch-Site": "cross-site"}).status_code == 401
