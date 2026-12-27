insert into public.life_areas (owner_id, key, name, position)
select
    profiles.id,
    defaults.key,
    defaults.name,
    defaults.position
from public.profiles as profiles
cross join (
    values
        ('work', 'Work', 0),
        ('learning', 'Learning', 1),
        ('health', 'Health', 2),
        ('finance', 'Finance', 3),
        ('relationships', 'Relationships', 4),
        ('home', 'Home', 5),
        ('leisure_experiences', 'Leisure & Experiences', 6)
) as defaults(key, name, position)
on conflict (owner_id, key) do nothing;
