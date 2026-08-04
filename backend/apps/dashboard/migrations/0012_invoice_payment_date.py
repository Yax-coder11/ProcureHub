from django.db import migrations, models


class Migration(migrations.Migration):

    dependencies = [
        ('dashboard', '0011_remove_notification_user_delete_activitylog_and_more'),
    ]

    operations = [
        migrations.AddField(
            model_name='invoice',
            name='payment_date',
            field=models.DateTimeField(
                blank=True,
                null=True,
                help_text='Timestamp when this invoice was marked as paid',
            ),
        ),
    ]
