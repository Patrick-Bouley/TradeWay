create table all_histories (
    sender uuid, -- optional 
    reader uuid, -- foreigh key
    msg text, 
    sent_at timestamp without time zone,
); -- sender reader pair, rls compliant, no pk, all history in one table, assuem only one 1 to 1 chat
-- user can store copy on local

select sender || ',' || reader || ',' || msg || ',' || sent_at 
from all_histories 
where (select auth.uid()) in (sender, reader) 
    and the_other_user_uid in (sender, reader) -- idk how we implement users
    -- and sent_at >= current_timestamp - 30 -- optional for limiting a single query
    ;

-- suggested rls policy
-- ========DON'T USE UNLESS AGREED========================
create policy on all_histories
for select, insert
using (select auth.uid()) in (sender, reader);
-- ========DON'T USE UNLESS AGREED========================