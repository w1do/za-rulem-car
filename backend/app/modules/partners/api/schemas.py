from pydantic import BaseModel, Field

from app.modules.partners.enums import PartnerCategory
from app.modules.partners.models import Banner, Partner, PartnerLink


class NearbyPartnerItem(BaseModel):
    id: int = Field(description="Идентификатор партнёра")
    name: str = Field(description="Название")
    category: PartnerCategory = Field(description="Категория партнёра")
    address: str = Field(description="Адрес точки")
    distance_km: float = Field(description="Расстояние от запрошенной точки в километрах")
    is_ad: bool = Field(description="Материал размещён на рекламных условиях")


class NearbyPartnerList(BaseModel):
    items: list[NearbyPartnerItem] = Field(description="Партнёры по возрастанию расстояния")


class PartnerLinkView(BaseModel):
    id: int = Field(description="Идентификатор ссылки для /public/go/{link_id}")
    title: str = Field(description="Текст ссылки")
    target_url: str = Field(description="Куда ведёт ссылка")
    clicks: int = Field(description="Сколько переходов по ссылке учтено")

    @classmethod
    def from_link(cls, link: PartnerLink, clicks: int) -> "PartnerLinkView":
        return cls(id=link.id, title=link.title, target_url=link.target_url, clicks=clicks)


class PartnerView(BaseModel):
    id: int = Field(description="Идентификатор партнёра")
    slug: str = Field(description="Адрес карточки на сайте")
    name: str = Field(description="Название")
    category: PartnerCategory = Field(description="Категория")
    description: str | None = Field(description="Описание предложения")
    address: str = Field(description="Адрес")
    lat: float = Field(description="Широта")
    lon: float = Field(description="Долгота")
    phone: str | None = Field(description="Телефон")
    website_url: str | None = Field(description="Сайт партнёра")
    logo_url: str | None = Field(description="Логотип")
    is_ad: bool = Field(description="Рекламное размещение")
    links: list[PartnerLinkView] = Field(description="Партнёрские ссылки с учётом переходов")

    @classmethod
    def from_partner(
        cls, partner: Partner, links: list[PartnerLink], clicks: dict[int, int]
    ) -> "PartnerView":
        return cls(
            id=partner.id,
            slug=partner.slug,
            name=partner.name,
            category=partner.category,
            description=partner.description,
            address=partner.address,
            lat=partner.lat,
            lon=partner.lon,
            phone=partner.phone,
            website_url=partner.website_url,
            logo_url=partner.logo_url,
            is_ad=partner.is_ad,
            links=[PartnerLinkView.from_link(link, clicks.get(link.id, 0)) for link in links],
        )


class BannerItem(BaseModel):
    id: int = Field(description="Идентификатор баннера")
    image_url: str = Field(description="Картинка баннера")
    target_url: str = Field(description="Куда ведёт баннер")
    title: str = Field(description="Заголовок баннера")
    link_id: int | None = Field(
        description="Партнёрская ссылка баннера для перехода через /public/go"
    )
    is_ad: bool = Field(default=True, description="Рекламный блок, обязательная пометка")

    @classmethod
    def from_banner(cls, banner: Banner, link_id: int | None) -> "BannerItem":
        return cls(
            id=banner.id,
            image_url=banner.image_url,
            target_url=banner.target_url,
            title=banner.title,
            link_id=link_id,
        )


class BannerList(BaseModel):
    items: list[BannerItem] = Field(description="Активные баннеры размещения")
