ALTER TABLE boj_bada.`user`
  ADD COLUMN profile_image_url VARCHAR(512) NULL AFTER profile_image_updated_at;

UPDATE boj_bada.`user`
  SET profile_image_updated_at = NULL
  WHERE profile_image_url IS NULL AND profile_image_updated_at IS NOT NULL;
