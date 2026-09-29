import { MiddlewareRoute, validateAndTransformBody } from "@medusajs/framework/http"
import { z } from "@medusajs/framework/zod"

export const CreateWishlistItemSchema = z.object({
  variant_id: z.string().min(1),
})

export type CreateWishlistItemType = z.infer<typeof CreateWishlistItemSchema>

export const wishlistItemMiddlewares: MiddlewareRoute[] = [
  {
    matcher: "/store/customers/me/wishlists/items",
    method: "POST",
    middlewares: [validateAndTransformBody(CreateWishlistItemSchema)],
  },
]
