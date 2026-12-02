import { ensureCatalogReady } from '../../utils/seed'
import { hasShopeeOfficialProductLink } from '../../utils/shopee'
import { isShopeeOnlyCatalogEnabled } from '../../utils/catalog-visibility'

export default defineEventHandler(async (event) => {
  const slug = String(getRouterParam(event, 'slug') || '').trim().toLowerCase()
  const shopeeOnlyCatalog = isShopeeOnlyCatalogEnabled()
  const store = useStore()
  await ensureCatalogReady(store)

  const [allPagesRaw, catalogProducts] = await Promise.all([
    store.find('pages', { orderBy: 'sortOrder', orderDir: 'asc' }),
    shopeeOnlyCatalog ? store.find('products', { where: { status: 'active' } }) : Promise.resolve([])
  ])
  const publishedPages = allPagesRaw.filter((p) => p.status !== 'draft')
  const visibleProductIds = new Set(
    catalogProducts.filter((p) => p.status === 'active' && hasShopeeOfficialProductLink(p)).map((p) => Number(p.id))
  )
  const requestedPage = publishedPages.find((p) => String(p.slug || '').toLowerCase() === slug)
  const requestedProductIds = Array.isArray(requestedPage?.productIds)
    ? requestedPage.productIds.map((id: any) => Number(id))
    : []

  if (
    !requestedPage ||
    (shopeeOnlyCatalog && requestedProductIds.length > 0 && !requestedProductIds.every((id) => visibleProductIds.has(id)))
  ) {
    throw createError({ statusCode: 404, statusMessage: 'Page not found' })
  }
  const allPages = publishedPages.filter((row) => {
    if (!shopeeOnlyCatalog || !Array.isArray(row.productIds) || !row.productIds.length) return true
    return row.productIds.every((id: any) => visibleProductIds.has(Number(id)))
  })
  const page = requestedPage

  const parent = page.parentId
    ? allPages.find((p) => Number(p.id) === Number(page.parentId)) || null
    : null
  const toPublicPageMeta = (row: Record<string, any>) => {
    const { contentTh: _ct, contentEn: _ce, ...meta } = row
    return shopeeOnlyCatalog && Array.isArray(meta.productIds)
      ? { ...meta, productIds: meta.productIds.filter((id: any) => visibleProductIds.has(Number(id))) }
      : meta
  }
  const children = allPages
    .filter((p) => Number(p.parentId) === Number(page.id))
    .map(toPublicPageMeta)
  const siblings = page.parentId
    ? allPages
        .filter((p) => Number(p.parentId) === Number(page.parentId) && Number(p.id) !== Number(page.id))
        .map(toPublicPageMeta)
    : []

  // Hydrate linked Related Products (`productIds`)
  const productIds: number[] = Array.isArray(page.productIds)
    ? page.productIds.map((x: any) => Number(x)).filter(Boolean)
    : []

  let relatedProducts: any[] = []
  if (productIds.length > 0) {
    const [allProds, allBrands] = await Promise.all([
      shopeeOnlyCatalog ? Promise.resolve(catalogProducts) : store.all('products'),
      store.all('brands')
    ])
    const brandMap = new Map(allBrands.map((b) => [Number(b.id), b]))
    const prodMap = new Map(allProds.map((pr) => [Number(pr.id), pr]))
    relatedProducts = productIds
      .map((pid) => prodMap.get(pid))
      .filter((pr) => pr && pr.status === 'active' && (!shopeeOnlyCatalog || hasShopeeOfficialProductLink(pr)))
      .map((pr: any) => {
        const bObj = pr.brandId ? brandMap.get(Number(pr.brandId)) : null
        return {
          ...pr,
          shopeeLinked: hasShopeeOfficialProductLink(pr),
          brand: bObj || pr.brand,
          brandName: bObj?.name || pr.brand,
          brandSlug: bObj?.slug || pr.brand
        }
      })
  } else if (page.brandSlug && (page.pageType === 'series_story' || page.pageType === 'brand_gate')) {
    const fallback = await store.find('products', {
      where: { brand: String(page.brandSlug), status: 'active' },
      orderBy: 'sortOrder',
      orderDir: 'asc',
      limit: shopeeOnlyCatalog ? 1000 : 6
    })
    relatedProducts = (shopeeOnlyCatalog
      ? fallback.filter((pr) => hasShopeeOfficialProductLink(pr)).slice(0, 6)
      : fallback
    ).map((pr) => ({ ...pr, shopeeLinked: hasShopeeOfficialProductLink(pr) }))
  }

  if (shopeeOnlyCatalog && productIds.length > 0 && relatedProducts.length === 0) {
    throw createError({ statusCode: 404, statusMessage: 'Page not found' })
  }

  return {
    page: {
      ...page,
      ...(shopeeOnlyCatalog ? { productIds: relatedProducts.map((pr) => Number(pr.id)) } : {}),
      styleConfig: page.styleConfig || {
        fontFamily: 'Prompt',
        headingColor: '#ffffff',
        textColor: '#23264d',
        accentColor: '#1d2088',
        bgColor: '#0e1535',
        overlayOpacity: 0.56,
        headingSize: 'xl'
      },
      excerptTh: page.excerptTh || page.summary || '',
      published: page.status !== 'draft'
    },
    parent: parent ? { id: parent.id, slug: parent.slug, titleTh: parent.titleTh || parent.title, titleEn: parent.titleEn, routePath: parent.routePath } : null,
    children,
    siblings,
    relatedProducts
  }
})
