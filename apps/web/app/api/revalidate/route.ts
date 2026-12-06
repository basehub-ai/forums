import { createHash, timingSafeEqual } from "node:crypto"
import { revalidatePath, revalidateTag } from "next/cache"
import { z } from "zod"

// Compare secrets in constant time. Both sides are hashed so the buffers are
// always the same length; a missing value never matches.
const isValidSecret = (received: string, expected: string | undefined) => {
  if (!expected) return false
  const hash = (value: string) => createHash("sha256").update(value).digest()
  return timingSafeEqual(hash(received), hash(expected))
}

export const POST = async (request: Request) => {
  const { secret, paths, tags } = z
    .object({
      secret: z.string(),
      paths: z.string().array(),
      tags: z.string().array().optional(),
    })
    .parse(await request.json())

  if (!isValidSecret(secret, process.env.REVALIDATE_SECRET)) {
    return Response.json({ error: "Invalid secret" }, { status: 401 })
  }

  for (const path of paths) {
    revalidatePath(path)
  }
  for (const tag of tags ?? []) {
    revalidateTag(tag, "max")
  }

  return Response.json({ ok: true })
}
