import json
from pathlib import Path

from django.core.management.base import BaseCommand
from django.utils.text import slugify

from catalog.models import Brand, Category, City, Country, State

# Country -> State -> Cities, loaded from data/locations.json. Includes every city
# referenced by the frontend's Navbar location dropdown, plus a couple more per state.
LOCATIONS_FILE = Path(__file__).resolve().parent.parent.parent / "data" / "locations.json"


def load_locations():
    with open(LOCATIONS_FILE, encoding="utf-8") as f:
        return json.load(f)


# Mirrors the MEGA_MENU_CATEGORIES structure in
# frontend/src/components/CategoryBar.jsx, including lucide-react icon
# names so the frontend can map icon_name -> <Icon /> directly.
CATEGORIES = [
    {
        "name": "Mobiles",
        "icon_name": "Smartphone",
        "subcategories": ["Mobile Phones", "Accessories", "Tablets", "Smart Watches"],
    },
    {
        "name": "Vehicles",
        "icon_name": "Car",
        "subcategories": [
            "Cars",
            "Cars Accessories",
            "Motorbikes",
        ],
    },
    {
        "name": "Property for Rent",
        "icon_name": "Building2",
        "subcategories": ["Houses", "Flats", "Rooms", "Shops", "Offices"],
    },
    {
        "name": "Property for Sale",
        "icon_name": "Building2",
        "subcategories": ["Houses", "Flats", "Plots", "Commercial Property"],
    },
    {
        "name": "Electronics & Home Appliances",
        "icon_name": "Tv",
        "subcategories": [
            "TVs, Video & Audio",
            "Fridges & Freezers",
            "Air Conditioners",
            "Cameras",
            "Computers & Laptops",
            "Generators & Power Solutions",
        ],
    },
    {
        "name": "Jobs",
        "icon_name": "Briefcase",
        "subcategories": ["IT", "Sales & Marketing", "Customer Service", "Driver", "Teacher"],
    },
    {
        "name": "Services",
        "icon_name": "Wrench",
        "subcategories": [
            "Home Maintenance",
            "Tutoring & Classes",
            "Event Services",
            "Health & Beauty",
        ],
    },
    {
        "name": "Animals",
        "icon_name": "Dog",
        "subcategories": ["Dogs", "Cats", "Birds", "Livestock"],
    },
    {
        "name": "Books, Sports & Hobbies",
        "icon_name": "BookOpen",
        "subcategories": ["Books", "Musical Instruments", "Sports Equipment"],
    },
    {
        "name": "Kids",
        "icon_name": "Baby",
        "subcategories": ["Toys", "Baby Care", "Kids Clothing"],
    },
    {
        "name": "Furniture & Home Decor",
        "icon_name": "Sofa",
        "subcategories": ["Sofas", "Beds", "Tables & Chairs", "Decor"],
    },
    {
        "name": "Fashion & Beauty",
        "icon_name": "Shirt",
        "subcategories": ["Men's Fashion", "Women's Fashion", "Watches", "Jewelry"],
    },
]


# Brands offered per leaf subcategory on the "Post Your Ad" form. Subcategories not
# listed here simply have no seeded brands, so the frontend hides the Brand field entirely.
SUBCATEGORY_BRANDS = {
    "Mobile Phones": [
        "Apple",
        "Samsung",
        "Xiaomi",
        "Vivo",
        "Oppo",
        "Realme",
        "Infinix",
        "Tecno",
        "OnePlus",
        "Google",
        "Nokia",
        "Huawei",
        "Nothing",
        "Other",
    ],
    "Tablets": [
        "Apple",
        "Samsung",
        "Lenovo",
        "Xiaomi",
        "Huawei",
        "Amazon",
        "Microsoft",
        "Other",
    ],
    "Smart Watches": [
        "Apple",
        "Samsung",
        "Xiaomi / Redmi",
        "Huawei",
        "Amazfit",
        "Haylou",
        "Audionic",
        "Ronin",
        "Yolo",
        "Faster",
        "Other",
    ],
    "Accessories": [
        "Anker",
        "Baseus",
        "Samsung",
        "Apple",
        "Joyroom",
        "Ronin",
        "Audionic",
        "Faster",
        "Ugreen",
        "Other",
    ],
    "Computers & Laptops": [
        "Dell",
        "HP",
        "Lenovo",
        "Apple",
        "Asus",
        "Acer",
        "MSI",
        "Samsung",
        "Toshiba",
        "Other",
    ],
    "TVs, Video & Audio": [
        "TCL",
        "Samsung",
        "LG",
        "Sony",
        "EcoStar",
        "Haier",
        "Orient",
        "Panasonic",
        "Hisense",
        "Other",
    ],
    "Cameras": [
        "Canon",
        "Nikon",
        "Sony",
        "Fujifilm",
        "Panasonic (LUMIX)",
        "Olympus",
        "Leica",
        "GoPro",
        "DJI",
        "Pentax",
        "Sigma",
        "Tamron",
        "Other",
    ],
    "Fridges & Freezers": [
        "Haier",
        "Dawlance",
        "Gree",
        "PEL",
        "Orient",
        "Kenwood",
        "Waves",
        "LG",
        "Samsung",
        "Other",
    ],
    "Air Conditioners": [
        "Haier",
        "Dawlance",
        "Gree",
        "PEL",
        "Orient",
        "Kenwood",
        "Waves",
        "LG",
        "Samsung",
        "Other",
    ],
    "Generators & Power Solutions": [
        "Homage",
        "Inverex",
        "Crown",
        "EcoStar",
        "Honda",
        "Yamaha",
        "Other",
    ],
    "Cars": [
        "Toyota",
        "Honda",
        "Suzuki",
        "Hyundai",
        "Kia",
        "Nissan",
        "MG",
        "Changan",
        "Haval",
        "Proton",
        "Audi",
        "BMW",
        "Mercedes-Benz",
        "Other",
    ],
    "Cars Accessories": [
        "Pioneer",
        "JBL",
        "70mai",
        "Baseus",
        "Meguiar's",
        "Formula 1",
        "Other",
    ],
    "Motorbikes": [
        "Honda",
        "Yamaha",
        "Suzuki",
        "Unique",
        "Super Power",
        "Road Prince",
        "United",
        "Hi-Speed",
        "Crown",
        "Other",
    ],
}


class Command(BaseCommand):
    help = "Seed the database with countries/states/cities, categories, and subcategory brands."

    def handle(self, *args, **options):
        locations_created = self.seed_locations()
        categories_created = self.seed_categories()
        brands_created = self.seed_brands()
        self.stdout.write(
            self.style.SUCCESS(
                f"Seed complete: {locations_created} locations, "
                f"{categories_created} categories (including subcategories), "
                f"{brands_created} brands."
            )
        )

    def seed_locations(self):
        created = 0
        for country_name, country_data in load_locations().items():
            country, was_created = Country.objects.get_or_create(
                name=country_name,
                defaults={"code": country_data["code"]},
            )
            created += int(was_created)

            for state_name, cities in country_data["states"].items():
                state, was_created = State.objects.get_or_create(
                    name=state_name,
                    country=country,
                )
                created += int(was_created)

                for city_name in cities:
                    _, was_created = City.objects.get_or_create(
                        name=city_name,
                        state=state,
                    )
                    created += int(was_created)
        return created

    def seed_categories(self):
        created = 0
        for order, entry in enumerate(CATEGORIES):
            parent, was_created = Category.objects.get_or_create(
                name=entry["name"],
                parent=None,
                defaults={
                    "slug": slugify(entry["name"]),
                    "icon_name": entry["icon_name"],
                    "order": order,
                },
            )
            created += int(was_created)

            for sub_order, sub_name in enumerate(entry["subcategories"]):
                _, was_created = Category.objects.get_or_create(
                    name=sub_name,
                    parent=parent,
                    defaults={"slug": slugify(sub_name), "order": sub_order},
                )
                created += int(was_created)
        return created

    def seed_brands(self):
        created = 0
        for subcategory_name, brand_names in SUBCATEGORY_BRANDS.items():
            subcategory = Category.objects.filter(name=subcategory_name, parent__isnull=False).first()
            if not subcategory:
                continue

            for order, brand_name in enumerate(brand_names):
                _, was_created = Brand.objects.get_or_create(
                    subcategory=subcategory,
                    slug=slugify(brand_name),
                    defaults={"name": brand_name, "order": order},
                )
                created += int(was_created)
        return created
