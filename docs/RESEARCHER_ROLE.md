# Granting the researcher role

No one gets the role automatically. The project owner assigns it manually in the backend SQL editor:

```sql
-- find the user
select id, email from auth.users where email = 'person@example.edu';
-- grant
insert into public.user_roles (user_id, role) values ('<user-uuid>', 'researcher');
-- revoke
delete from public.user_roles where user_id = '<user-uuid>' and role = 'researcher';
```

`/admin` checks the role on the server (`has_role`) before showing or exporting anything.
