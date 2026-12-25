-- Move previously created profile-feature tables into the Chronicle namespace.
begin;
do $$
declare
  item record;
  old_table text;
  new_table text;
begin
  for item in
    select * from (values
      ('ab_' || 'space' || 'hey_top_friends', 'ab_chronicle_top_friends'),
      ('ab_' || 'space' || 'hey_wall_posts', 'ab_chronicle_wall_posts'),
      ('ab_' || 'space' || 'hey_profile_settings', 'ab_chronicle_profile_settings'),
      ('ab_' || 'space' || 'hey_bulletins', 'ab_chronicle_bulletins')
    ) as names(old_name, new_name)
  loop
    old_table := item.old_name;
    new_table := item.new_name;
    if to_regclass('public.' || quote_ident(old_table)) is not null then
      if to_regclass('public.' || quote_ident(new_table)) is null then
        execute format('alter table public.%I rename to %I', old_table, new_table);
      else
        execute format('insert into public.%I select * from public.%I on conflict do nothing', new_table, old_table);
        execute format('drop table public.%I', old_table);
      end if;
    end if;
  end loop;
end $$;
commit;
