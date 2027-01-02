-- Apply after game-records.sql, then deploy game-records and swing-scores.
-- fp_swing_save forwards to fp_records_save. Both now write to this one table.
-- The Edge Functions cap names at 20 grapheme clusters. PostgreSQL counts Unicode
-- code points instead. Allow enough space for joined emoji while bounding index keys.
alter table fp_records_private.best
  drop constraint best_nickname_check,
  add constraint best_nickname_check check (char_length(nickname) between 1 and 256
    and nickname = btrim(nickname)
    and nickname is NFC normalized
    and (nickname collate "C") !~ U&'[\0001-\001F\007F-\009F\061C\200E\200F\2028-\202E\2066-\2069]'
    and (nickname collate "C") ~ U&'[^\0020\00A0\00AD\034F\1680\180B-\180F\2000-\200D\202F\205F-\206F\2800\3000\FE00-\FE0F\FEFF]');
