from django.db import migrations


def backfill_type(apps, schema_editor):
    Location = apps.get_model("catalog", "Location")
    Location.objects.filter(parent__isnull=True).update(type="country")
    Location.objects.filter(parent__isnull=False, parent__parent__isnull=True).update(type="province")
    Location.objects.filter(parent__parent__isnull=False).update(type="city")


def noop_reverse(apps, schema_editor):
    pass


class Migration(migrations.Migration):

    dependencies = [
        ("catalog", "0004_remove_location_unique_location_slug_per_parent_and_more"),
    ]

    operations = [
        migrations.RunPython(backfill_type, noop_reverse),
    ]
