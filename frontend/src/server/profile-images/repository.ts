import 'server-only';
import type { RowDataPacket } from 'mysql2/promise';
import { db } from '@/server/db';
import { profileImageCacheDays } from './validation';

export interface MemberProfileImageRecord extends RowDataPacket {
  readonly id: number;
  readonly handle: string;
  readonly solvedHandle: string;
  readonly profileImageUrl: string | null;
  readonly freshFor: number | string;
}

export interface FreshProfileImageRow extends RowDataPacket {
  readonly handle: string;
  readonly profileImageUrl: string | null;
}

export async function findMemberProfileImage(handle: string): Promise<MemberProfileImageRecord | null> {
  const [rows] = await db.execute<MemberProfileImageRecord[]>(`
    SELECT u.id, u.handle,
      COALESCE(a.solved_ac_handle, u.solved_ac_handle, u.handle) AS solvedHandle,
      u.profile_image_url AS profileImageUrl,
      COALESCE(TIMESTAMPDIFF(SECOND, UTC_TIMESTAMP(3), u.profile_image_updated_at + INTERVAL ${profileImageCacheDays} DAY), 0) AS freshFor
    FROM user u LEFT JOIN solved_ac_accounts a ON a.user_id = u.id
    WHERE u.handle = ? AND u.ignored = 0 LIMIT 1
  `, [handle]);
  return rows[0] ?? null;
}

export async function listFreshProfileImageRows(): Promise<readonly FreshProfileImageRow[]> {
  const [rows] = await db.execute<FreshProfileImageRow[]>(`
    SELECT handle, profile_image_url AS profileImageUrl
    FROM user
    WHERE ignored = 0
      AND profile_image_updated_at IS NOT NULL
      AND profile_image_updated_at + INTERVAL ${profileImageCacheDays} DAY > UTC_TIMESTAMP(3)
  `);
  return rows;
}

export async function saveMemberProfileImage(
  id: number,
  handle: string,
  profileImageUrl: string | null,
): Promise<void> {
  await db.execute(
    'UPDATE user SET profile_image_url = ?, profile_image_updated_at = UTC_TIMESTAMP(3) WHERE id = ? AND handle = ? AND ignored = 0',
    [profileImageUrl, id, handle],
  );
}
