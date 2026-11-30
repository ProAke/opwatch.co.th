import { isShopeeOnlyCatalogEnabled, isStorefrontProductVisible } from '../../utils/catalog-visibility'

export default defineEventHandler(async (event) => {
  const body = await readBody(event)
  const customerName = String(body?.customerName || 'ผู้ใช้งานจริง').trim()
  const comment = String(body?.comment || '').trim()
  if (!comment || comment.length < 4) {
    throw createError({ statusCode: 400, statusMessage: 'กรุณาระบุข้อความรีวิวอย่างน้อย 4 ตัวอักษร' })
  }

  const store = useStore()
  const shopeeOnlyCatalog = isShopeeOnlyCatalogEnabled()
  const products = await store.all('products').catch(() => [])
  let productId = Number(body?.productId || 0)
  if (!productId) {
    const firstProd = products.find((p: any) => isStorefrontProductVisible(p, shopeeOnlyCatalog))
    productId = firstProd ? Number(firstProd.id) : 0
  }
  const selectedProduct = products.find((p: any) => Number(p.id) === productId)
  if (!selectedProduct || !isStorefrontProductVisible(selectedProduct, shopeeOnlyCatalog)) {
    throw createError({ statusCode: 400, statusMessage: 'กรุณาเลือกสินค้าที่เปิดแสดงในหน้าร้าน' })
  }

  const created = await store.create('reviews', {
    productId,
    customerName,
    rating: Math.min(5, Math.max(1, Number(body?.rating) || 5)),
    comment,
    status: 'approved'
  })
  return { ok: true, review: created }
})
