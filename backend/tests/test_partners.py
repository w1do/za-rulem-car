from httpx import AsyncClient

from tests.helpers import FakeMailer, login


async def _partner(client: AsyncClient, headers: dict[str, str], **overrides: object) -> dict:
    payload: dict[str, object] = {
        "slug": "fuel-card-plus",
        "name": "Топливная карта Плюс",
        "category": "fuel_card",
        "description": "Скидка 7% на АЗС партнёра",
        "address": "Москва, Ленинградское шоссе, 12",
        "lat": 55.84,
        "lon": 37.48,
        "phone": "+7 495 000-00-00",
        "website_url": "https://partner.example",
        "links": [
            {
                "title": "Оформить карту",
                "target_url": "https://partner.example/cards",
            }
        ],
    }
    payload.update(overrides)
    response = await client.post("/admin/partners", json=payload, headers=headers)
    assert response.status_code == 201, response.text
    return response.json()


async def test_draft_partner_hidden_until_moderation(
    client: AsyncClient, mailer: FakeMailer
) -> None:
    headers = await login(client, mailer, "admin@example.com")
    created = await _partner(client, headers)
    assert created["moderation_status"] == "pending"
    assert (await client.get("/public/partners/fuel-card-plus")).status_code == 404

    approved = await client.patch(
        f"/admin/partners/{created['id']}",
        json={"moderation_status": "approved"},
        headers=headers,
    )
    assert approved.status_code == 200
    card = await client.get("/public/partners/fuel-card-plus")
    assert card.status_code == 200
    body = card.json()
    assert body["name"] == "Топливная карта Плюс"
    assert body["is_ad"] is True
    assert body["links"][0]["title"] == "Оформить карту"


async def test_partner_slug_is_validated(client: AsyncClient, mailer: FakeMailer) -> None:
    headers = await login(client, mailer, "admin@example.com")
    response = await client.post(
        "/admin/partners",
        json={
            "slug": "Кириллица",
            "name": "Партнёр",
            "category": "parts",
            "address": "Адрес",
            "lat": 55.7,
            "lon": 37.6,
        },
        headers=headers,
    )
    assert response.status_code == 422
    assert response.json()["error"]["details"][0]["field"] == "slug"


async def test_partner_list_filters_by_category(client: AsyncClient, mailer: FakeMailer) -> None:
    headers = await login(client, mailer, "admin@example.com")
    await _partner(client, headers)
    await _partner(client, headers, slug="parts-shop", name="Запчасти", category="parts")

    filtered = await client.get("/admin/partners", params={"category": "parts"}, headers=headers)
    assert filtered.status_code == 200
    assert filtered.json()["total"] == 1
    assert filtered.json()["items"][0]["slug"] == "parts-shop"


async def test_banner_served_with_ad_mark(client: AsyncClient, mailer: FakeMailer) -> None:
    headers = await login(client, mailer, "admin@example.com")
    created = await client.post(
        "/admin/banners",
        json={
            "placement": "home",
            "title": "Скидка на топливо",
            "image_url": "https://cdn.example/banner.png",
            "target_url": "https://partner.example/promo",
        },
        headers=headers,
    )
    assert created.status_code == 201

    served = await client.get("/public/banners", params={"placement": "home"})
    assert served.status_code == 200
    items = served.json()["items"]
    assert len(items) == 1
    assert items[0]["is_ad"] is True
    assert items[0]["title"] == "Скидка на топливо"


async def test_expired_banner_is_not_served(client: AsyncClient, mailer: FakeMailer) -> None:
    headers = await login(client, mailer, "admin@example.com")
    await client.post(
        "/admin/banners",
        json={
            "placement": "home",
            "title": "Старая акция",
            "image_url": "https://cdn.example/old.png",
            "target_url": "https://partner.example/old",
            "valid_to": "2020-01-01T00:00:00Z",
        },
        headers=headers,
    )
    served = await client.get("/public/banners", params={"placement": "home"})
    assert served.json()["items"] == []


async def test_link_click_counted_once_per_day(client: AsyncClient, mailer: FakeMailer) -> None:
    headers = await login(client, mailer, "admin@example.com")
    created = await _partner(client, headers, moderation_status="approved")
    link_id = created["links"][0]["id"]

    first = await client.get(f"/public/go/{link_id}", follow_redirects=False)
    second = await client.get(f"/public/go/{link_id}", follow_redirects=False)
    assert first.status_code == 302
    assert first.headers["location"] == "https://partner.example/cards"
    assert second.status_code == 302

    dashboard = await client.get("/admin/dashboard", headers=headers)
    assert dashboard.json()["partners"]["clicks"] == 1
    card = await client.get("/public/partners/fuel-card-plus")
    assert card.json()["links"][0]["clicks"] == 1


async def test_inactive_link_returns_not_found(client: AsyncClient, mailer: FakeMailer) -> None:
    headers = await login(client, mailer, "admin@example.com")
    created = await _partner(client, headers, moderation_status="approved")
    link_id = created["links"][0]["id"]
    await client.patch(
        f"/admin/partners/{created['id']}",
        json={"links": []},
        headers=headers,
    )

    response = await client.get(f"/public/go/{link_id}", follow_redirects=False)
    assert response.status_code == 404
    assert response.json()["error"]["code"] == "not_found"


async def test_banner_impressions_counted_once_per_day(
    client: AsyncClient, mailer: FakeMailer
) -> None:
    headers = await login(client, mailer, "admin@example.com")
    await client.post(
        "/admin/banners",
        json={
            "placement": "home",
            "title": "Акция",
            "image_url": "https://cdn.example/a.png",
            "target_url": "https://partner.example/a",
        },
        headers=headers,
    )
    await client.get("/public/banners", params={"placement": "home"})
    await client.get("/public/banners", params={"placement": "home"})

    dashboard = await client.get("/admin/dashboard", headers=headers)
    assert dashboard.json()["partners"]["impressions"] == 1


async def test_partner_patch_by_path_id_deactivates_card(
    client: AsyncClient, mailer: FakeMailer
) -> None:
    headers = await login(client, mailer, "admin@example.com")
    created = await _partner(client, headers, moderation_status="approved")
    assert (await client.get("/public/partners/fuel-card-plus")).status_code == 200

    deactivated = await client.patch(
        f"/admin/partners/{created['id']}", json={"is_active": False}, headers=headers
    )
    assert deactivated.status_code == 200
    assert deactivated.json()["is_active"] is False
    assert (await client.get("/public/partners/fuel-card-plus")).status_code == 404


async def test_affiliate_banner_exposes_partner_link_id(
    client: AsyncClient, mailer: FakeMailer
) -> None:
    headers = await login(client, mailer, "admin@example.com")
    partner = await _partner(client, headers, moderation_status="approved")
    link_id = partner["links"][0]["id"]
    created = await client.post(
        "/admin/banners",
        json={
            "placement": "affiliate",
            "title": "Партнёрская ссылка",
            "image_url": "https://cdn.example/affiliate.png",
            "target_url": "https://partner.example/cards",
        },
        headers=headers,
    )
    assert created.status_code == 201, created.text

    served = await client.get("/public/banners", params={"placement": "affiliate"})
    assert served.status_code == 200
    assert [item["id"] for item in served.json()["items"]] == [created.json()["id"]]
    assert served.json()["items"][0]["link_id"] == link_id

    plain = await client.post(
        "/admin/banners",
        json={
            "placement": "home",
            "title": "Обычная акция",
            "image_url": "https://cdn.example/home.png",
            "target_url": "https://partner.example/promo",
        },
        headers=headers,
    )
    assert plain.status_code == 201
    home = await client.get("/public/banners", params={"placement": "home"})
    assert home.json()["items"][0]["link_id"] is None


async def test_admin_partner_links_expose_clicks(
    client: AsyncClient, mailer: FakeMailer
) -> None:
    headers = await login(client, mailer, "admin@example.com")
    created = await _partner(client, headers, moderation_status="approved")
    link_id = created["links"][0]["id"]
    assert created["links"][0]["clicks"] == 0

    clicked = await client.get(f"/public/go/{link_id}", follow_redirects=False)
    assert clicked.status_code == 302

    listed = await client.get(
        "/admin/partners", params={"q": "fuel-card-plus"}, headers=headers
    )
    assert listed.json()["items"][0]["links"][0]["clicks"] == 1

    patched = await client.patch(
        f"/admin/partners/{created['id']}",
        json={"name": "Топливная карта Плюс"},
        headers=headers,
    )
    assert patched.status_code == 200
    assert patched.json()["links"][0]["clicks"] == 1
