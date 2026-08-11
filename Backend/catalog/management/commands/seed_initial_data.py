from django.core.management.base import BaseCommand
from django.utils.text import slugify

from catalog.models import Category, Location

# Pakistan -> Province -> Cities. Includes every city referenced by the
# frontend's Navbar location dropdown, plus a couple more per province.
LOCATIONS = {
    "Pakistan": {
        "Punjab": ["Lahore", "Faisalabad", "Rawalpindi", "Multan", "Bahawalpur"],
        "Sindh": ["Karachi", "Hyderabad", "Sukkur"],
        "Khyber Pakhtunkhwa": ["Peshawar", "Abbottabad", "Mardan"],
        "Balochistan": ["Quetta", "Gwadar"],
        "Islamabad Capital Territory": ["Islamabad"],
    }
}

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
            "Motorcycles",
            "Auto Parts & Accessories",
            "Commercial Vehicles",
            "Boats",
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
        "subcategories": ["TVs", "Fridges & Freezers", "Air Conditioners", "Cameras", "Computers"],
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


class Command(BaseCommand):
    help = "Seed the database with Pakistani locations and the OLX-clone UI categories."

    def handle(self, *args, **options):
        locations_created = self.seed_locations()
        categories_created = self.seed_categories()
        self.stdout.write(
            self.style.SUCCESS(
                f"Seed complete: {locations_created} locations, "
                f"{categories_created} categories (including subcategories)."
            )
        )

    def seed_locations(self):
        created = 0
        for country_name, provinces in LOCATIONS.items():
            country, was_created = Location.objects.get_or_create(
                name=country_name,
                parent=None,
                defaults={"slug": slugify(country_name)},
            )
            created += int(was_created)

            for province_name, cities in provinces.items():
                province, was_created = Location.objects.get_or_create(
                    name=province_name,
                    parent=country,
                    defaults={"slug": slugify(province_name)},
                )
                created += int(was_created)

                for city_name in cities:
                    _, was_created = Location.objects.get_or_create(
                        name=city_name,
                        parent=province,
                        defaults={"slug": slugify(city_name)},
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
