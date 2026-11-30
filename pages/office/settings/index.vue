<script setup lang="ts">
definePageMeta({ layout: 'office', middleware: ['office'] })

const route = useRoute()
const officeAuth = useOfficeAuth()
const toast = useToast()
const { load: refreshPublicSite } = useSite()
const tab = ref<'company' | 'social' | 'catalog' | 'promo' | 'ai' | 'workspace' | 'security'>(
  route.query.tab === 'security' ? 'security' : route.query.tab === 'catalog' ? 'catalog' : 'company'
)

const [{ data, refresh }, { data: dbAudit, refresh: refreshAudit }, { data: staffData, refresh: refreshStaff }] = await Promise.all([
  useFetch<any>('/api/admin/settings'),
  useFetch<any>('/api/admin/db-audit'),
  useFetch<any>('/api/admin/staff')
])

const siteForm = reactive({
  name: 'OPWatch Thailand',
  companyName: 'บริษัท อินเตอร์ไทมส์ จำกัด',
  tagline: 'ตัวแทนจำหน่ายนาฬิกา Olym Pianus, Olympia Star และ Ogival อย่างเป็นทางการในประเทศไทย',
  email: 'info@opwatch.co.th',
  phone: '02 251 5777',
  address: '1091/229 ซอย 35 ถนนเพชรบุรีตัดใหม่ แขวงมักกะสัน เขตราชเทวี กรุงเทพมหานคร 10400',
  currency: 'THB',
  currencySymbol: '฿',
  shippingFee: 0,
  freeShippingThreshold: 0,
  announcement: 'ของแท้ 100% ประกันศูนย์ไทย 2 ปี โดย บริษัท อินเตอร์ไทมส์ จำกัด · ส่งด่วนฟรีทั่วไทย',
  lineId: 'opwatch.th',
  lineUrl: 'https://line.me/ti/p/~opwatch.th',
  facebookUrl: 'https://www.facebook.com/OPwatchThailand',
  tiktokUrl: 'https://www.tiktok.com/@opwatchthailand',
  shopeeUrl: 'https://shopee.co.th/opwatchthailand',
  shopeeOnlyCatalog: true,
  chatEnabled: true,
  chatGreetingTh: 'สวัสดีครับ ยินดีต้อนรับสู่ OPWatch Boutique สอบถามรุ่นนาฬิกา คูปอง หรือเช็คสาขาใกล้บ้านได้เลยครับ',
  promoHomeEnabled: true,
  promoHomeColumns: 4 as 3 | 4 | 6,
  promoHomeLimit: 8,
  giftWrapEnabled: true,
  giftWrapFee: 0,
  bahtPerPoint: 25,
  returnWindowDays: 14,
  warrantyYears: 2,
  giftCardEnabled: true,
  branchPickupEnabled: true,
  erpThemeColor: '#6C5CE7',
  autoImageEnhance: true,
  driveFolder: 'https://drive.google.com/drive/u/0/my-drive',
  requireShopeeSyncPassword: true
})

const securityForm = reactive({
  newSyncPassword: '',
  myCurrentPassword: '',
  myNewPassword: '',
  myConfirmPassword: ''
})
const staffPwMap = reactive<Record<number, string>>({})
const pwBusyId = ref<number | null>(null)
const myPwBusy = ref(false)

const aiForm = reactive({
  enabled: true,
  provider: 'auto' as 'auto' | 'openai' | 'openrouter' | 'google' | 'gemini' | 'anthropic' | 'custom',
  apiKey: '',
  baseUrl: 'https://openrouter.ai/api/v1',
  model: 'gpt-4o-mini'
})

watch(
  data,
  (val) => {
    if (val?.site) Object.assign(siteForm, val.site)
    if (val?.ai) {
      aiForm.enabled = val.ai.enabled !== false
      aiForm.provider = val.ai.provider || 'openai'
      aiForm.baseUrl = val.ai.baseUrl || 'https://api.openai.com/v1'
      aiForm.model = val.ai.model || 'gpt-4o-mini'
    }
  },
  { immediate: true }
)

const saving = ref(false)
const testingAi = ref(false)
const aiTestOutput = ref('')
const aiSiteCopyBusy = ref(false)

async function generateSiteCopyWithAi() {
  aiSiteCopyBusy.value = true
  try {
    const res = await $fetch<any>('/api/admin/ai/generate', {
      method: 'POST',
      body: {
        task: 'site_copy',
        input: { focus: siteForm.announcement || 'นาฬิกาของแท้ศูนย์ไทย 2 ปี ส่งฟรีทั่วประเทศ' }
      }
    })
    if (res?.result) {
      if (res.result.announcement) siteForm.announcement = res.result.announcement
      if (res.result.tagline) siteForm.tagline = res.result.tagline
      if (res.result.chatGreetingTh) siteForm.chatGreetingTh = res.result.chatGreetingTh
      toast.success('✨ AI ร่างข้อความประกาศและคำทักทายแชทให้เรียบร้อยแล้ว')
    }
  } catch {
    toast.error('เรียก AI ไม่สำเร็จ')
  } finally {
    aiSiteCopyBusy.value = false
  }
}

async function saveAllSettings() {
  saving.value = true
  try {
    const aiPayload: Record<string, any> = {
      enabled: aiForm.enabled,
      provider: aiForm.provider,
      baseUrl: aiForm.baseUrl,
      model: aiForm.model
    }
    if (aiForm.apiKey.trim()) aiPayload.apiKey = aiForm.apiKey.trim()

    await $fetch('/api/admin/settings', {
      method: 'PUT',
      body: {
        site: siteForm,
        ai: aiPayload,
        security: {
          requireShopeeSyncPassword: siteForm.requireShopeeSyncPassword,
          shopeeSyncPassword: securityForm.newSyncPassword.trim() || undefined
        }
      }
    })
    aiForm.apiKey = ''
    securityForm.newSyncPassword = ''
    await refresh()
    await refreshPublicSite()
    toast.success('บันทึกการตั้งค่าและรหัสผ่านความปลอดภัยทั้งหมดเรียบร้อย!')
  } catch (e: any) {
    toast.error(e?.data?.statusMessage || 'บันทึกการตั้งค่าไม่สำเร็จ')
  } finally {
    saving.value = false
  }
}

async function resetShopeeSyncPasswordToDefault() {
  saving.value = true
  try {
    await $fetch('/api/admin/settings', {
      method: 'PUT',
      body: {
        site: siteForm,
        security: { resetSyncPassword: true }
      }
    })
    securityForm.newSyncPassword = ''
    await refresh()
    toast.success('รีเซ็ตรหัสผ่านซิงก์ Shopee กลับเป็นค่าเริ่มต้น (Shopee@2324) แล้ว')
  } catch (e: any) {
    toast.error(e?.data?.statusMessage || 'รีเซ็ตรหัสผ่านไม่สำเร็จ')
  } finally {
    saving.value = false
  }
}

async function saveMyOwnPassword() {
  if (!securityForm.myCurrentPassword.trim() || securityForm.myNewPassword.trim().length < 6) {
    toast.error('กรุณากรอกรหัสผ่านปัจจุบัน และรหัสผ่านใหม่อย่างน้อย 6 ตัวอักษร')
    return
  }
  if (securityForm.myNewPassword.trim() !== securityForm.myConfirmPassword.trim()) {
    toast.error('รหัสผ่านใหม่และยืนยันรหัสผ่านไม่ตรงกัน')
    return
  }
  myPwBusy.value = true
  try {
    await $fetch('/api/office/auth/password', {
      method: 'POST',
      body: {
        currentPassword: securityForm.myCurrentPassword.trim(),
        newPassword: securityForm.myNewPassword.trim()
      }
    })
    securityForm.myCurrentPassword = ''
    securityForm.myNewPassword = ''
    securityForm.myConfirmPassword = ''
    toast.success('เปลี่ยนรหัสผ่านบัญชีของคุณเรียบร้อยแล้ว!')
  } catch (e: any) {
    toast.error(e?.data?.statusMessage || 'เปลี่ยนรหัสผ่านไม่สำเร็จ')
  } finally {
    myPwBusy.value = false
  }
}

async function quickSetStaffPassword(u: any) {
  const pw = String(staffPwMap[u.id] || '').trim()
  if (pw.length < 6) {
    toast.error('กรุณากำหนดรหัสผ่านใหม่อย่างน้อย 6 ตัวอักษร')
    return
  }
  pwBusyId.value = Number(u.id)
  try {
    await $fetch(`/api/admin/staff/${u.id}`, {
      method: 'PUT',
      body: { password: pw }
    })
    staffPwMap[u.id] = ''
    await refreshStaff()
    toast.success(`ตั้งรหัสผ่านใหม่ให้ "${u.name}" (${u.email}) เรียบร้อยแล้ว`)
  } catch (e: any) {
    toast.error(e?.data?.statusMessage || 'ไม่สามารถเปลี่ยนรหัสผ่านได้')
  } finally {
    pwBusyId.value = null
  }
}

async function testAiEngine() {
  testingAi.value = true
  try {
    const res = await $fetch<any>('/api/admin/ai/generate', {
      method: 'POST',
      body: {
        task: 'seo-aseo',
        input: { nameTh: 'Olym Pianus 899832AGS Sapphire Automatic', brand: 'Olym Pianus', price: 5900 }
      }
    })
    aiTestOutput.value = `[${res.provider}] Title: ${res.result?.seoTitle} | ASEO: ${res.result?.aseoSummary}`
    toast.success('ทดสอบระบบ AI สำเร็จ!')
  } catch {
    toast.error('ทดสอบ AI ไม่สำเร็จ')
  } finally {
    testingAi.value = false
  }
}

useHead({ title: 'ตั้งค่าทั้งหมด (Unified Master Settings) — OPWatch Office' })
</script>

<template>
  <div>
    <div class="erp-page-head">
      <div>
        <div class="erp-kicker">MODULE 7.6 · UNIFIED SYSTEM CONFIGURATION</div>
        <h1 class="erp-h1">ตั้งค่าทั้งหมด (Master Settings &amp; AI Configuration)</h1>
        <p class="erp-sub">
          ศูนย์รวมการตั้งค่าทั้งของเดิมและของใหม่: ข้อมูลบริษัท โซเชียลมีเดีย แชท โปรโมชั่นหน้าแรก (3/4/6 ช่อง) บริการห่อของขวัญ คะแนนสะสม และ AI API
        </p>
      </div>
      <button type="button" class="erp-btn erp-btn--primary" :disabled="saving" @click="saveAllSettings">
        {{ saving ? 'กำลังบันทึก...' : '💾 บันทึกการตั้งค่าทั้งหมด' }}
      </button>
    </div>

    <div class="erp-tabs">
      <button type="button" class="erp-tab" :class="{ 'is-active': tab === 'company' }" @click="tab = 'company'">
        🏢 1. ข้อมูลบริษัท &amp; การจัดส่ง
      </button>
      <button type="button" class="erp-tab" :class="{ 'is-active': tab === 'social' }" @click="tab = 'social'">
        💬 2. โซเชียลมีเดีย &amp; ระบบแชท
      </button>
      <button type="button" class="erp-tab" :class="{ 'is-active': tab === 'catalog' }" @click="tab = 'catalog'">
        🛍 3. สินค้าออนไลน์ &amp; Shopee
      </button>
      <button type="button" class="erp-tab" :class="{ 'is-active': tab === 'promo' }" @click="tab = 'promo'">
        🎁 4. โปรโมชั่นหน้าแรก (3|4|6) &amp; บริการพิเศษ
      </button>
      <button type="button" class="erp-tab" :class="{ 'is-active': tab === 'ai' }" @click="tab = 'ai'">
        ✨ 5. ตั้งค่า AI Engine &amp; API Key
      </button>
      <button type="button" class="erp-tab" :class="{ 'is-active': tab === 'workspace' }" @click="tab = 'workspace'">
        🎨 6. ธีมสีหลังบ้าน &amp; ฐานข้อมูลสด
      </button>
      <button type="button" class="erp-tab" :class="{ 'is-active': tab === 'security' }" @click="tab = 'security'">
        🔐 7. กำหนดรหัสผ่าน &amp; ความปลอดภัย
      </button>
    </div>

    <!-- TAB 1: COMPANY & SHIPPING -->
    <div v-if="tab === 'company'" class="erp-panel">
      <div class="erp-form-grid">
        <div class="erp-field">
          <label class="erp-label">ชื่อเว็บไซต์ / แบรนด์ร้านค้า</label>
          <input v-model="siteForm.name" class="erp-input" />
        </div>
        <div class="erp-field">
          <label class="erp-label">ชื่อนิติบุคคล (ผู้จัดจำหน่ายในไทย)</label>
          <input v-model="siteForm.companyName" class="erp-input" />
        </div>
        <div class="erp-field">
          <label class="erp-label">เบอร์โทรศัพท์ศูนย์บริการ</label>
          <input v-model="siteForm.phone" class="erp-input" />
        </div>
        <div class="erp-field">
          <label class="erp-label">อีเมลติดต่อ</label>
          <input v-model="siteForm.email" class="erp-input" />
        </div>
      </div>

      <div class="erp-field" style="margin-top:12px">
        <label class="erp-label">ที่อยู่สำนักงานใหญ่ / ศูนย์บริการประเทศไทย</label>
        <input v-model="siteForm.address" class="erp-input" />
      </div>

      <div class="erp-field" style="margin-top:12px">
        <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;margin-bottom:4px">
          <label class="erp-label">ข้อความประกาศแถบด้านบนเว็บไซต์ (Announcement)</label>
          <button type="button" class="erp-btn erp-btn--violet erp-btn--sm" :disabled="aiSiteCopyBusy" @click="generateSiteCopyWithAi">
            {{ aiSiteCopyBusy ? 'กำลังเขียน...' : '✨ ให้ AI ช่วยแต่งข้อความประกาศ & คำทักทายแชท' }}
          </button>
        </div>
        <input v-model="siteForm.announcement" class="erp-input" />
      </div>

      <div class="erp-form-grid" style="margin-top:12px">
        <div class="erp-field">
          <label class="erp-label">ค่าจัดส่งมาตรฐานในไทย (บาท · 0 = ส่งฟรี)</label>
          <input v-model.number="siteForm.shippingFee" type="number" class="erp-input" />
        </div>
        <div class="erp-field">
          <label class="erp-label">ยอดซื้อขั้นต่ำส่งฟรี (บาท)</label>
          <input v-model.number="siteForm.freeShippingThreshold" type="number" class="erp-input" />
        </div>
      </div>
    </div>

    <!-- TAB 2: SOCIAL & CHAT -->
    <div v-else-if="tab === 'social'" class="erp-panel">
      <div class="erp-form-grid">
        <div class="erp-field">
          <label class="erp-label">LINE Official ID</label>
          <input v-model="siteForm.lineId" class="erp-input" placeholder="opwatch.th" />
        </div>
        <div class="erp-field">
          <label class="erp-label">ลิงก์ LINE Official</label>
          <input v-model="siteForm.lineUrl" class="erp-input" />
        </div>
        <div class="erp-field">
          <label class="erp-label">ลิงก์ Facebook Page</label>
          <input v-model="siteForm.facebookUrl" class="erp-input" />
        </div>
        <div class="erp-field">
          <label class="erp-label">ลิงก์ TikTok Official</label>
          <input v-model="siteForm.tiktokUrl" class="erp-input" />
        </div>
        <div class="erp-field">
          <label class="erp-label">ลิงก์ Shopee Official Store</label>
          <input v-model="siteForm.shopeeUrl" class="erp-input" />
        </div>
        <div class="erp-field" style="justify-content:flex-end">
          <label style="display:flex;align-items:center;gap:8px;cursor:pointer;font-size:14px">
            <input v-model="siteForm.chatEnabled" type="checkbox" /> เปิดใช้งานปุ่มแชทลอย (Floating Omnichannel Chat Hub) บนหน้าเว็บ
          </label>
        </div>
      </div>

      <div class="erp-field" style="margin-top:14px">
        <label class="erp-label">ข้อความต้อนรับอัตโนมัติในกล่องแชทหน้าเว็บ (ภาษาไทย)</label>
        <textarea v-model="siteForm.chatGreetingTh" class="erp-textarea" rows="2" />
      </div>
    </div>

    <!-- TAB 3: PUBLIC CATALOG SOURCE MODE -->
    <div v-else-if="tab === 'catalog'" class="erp-panel">
      <div class="erp-panel__title" style="margin-bottom:8px">การแสดงสินค้าในหน้าร้านออนไลน์</div>
      <p class="muted" style="margin-bottom:18px;max-width:900px;line-height:1.7">
        เมื่อเปิด ระบบจะแสดงและรับคำสั่งซื้อเฉพาะสินค้าที่มี item ID และลิงก์สินค้ารายชิ้นซึ่งตรงกับร้าน Shopee Official เท่านั้น สินค้าเดิมหรือสินค้าช่องทางอื่นจะถูกซ่อนจากหน้าร้านจนกว่าจะปิดโหมดนี้
      </p>
      <div class="erp-field" style="padding:16px;border:1px solid #e9ebf6;border-radius:12px;background:#fbfbfe">
        <label style="display:flex;align-items:flex-start;gap:10px;cursor:pointer;font-size:15px;font-weight:700;color:#23264d">
          <input v-model="siteForm.shopeeOnlyCatalog" type="checkbox" style="margin-top:3px" />
          <span>เปิดโหมด “แสดงและขายเฉพาะสินค้า Shopee Official”</span>
        </label>
        <small class="muted" style="display:block;margin:8px 0 0 27px;line-height:1.6">
          {{ siteForm.shopeeOnlyCatalog
            ? 'สถานะปัจจุบัน: เปิด — สินค้าที่ไม่มีลิงก์ Shopee รายชิ้นที่ตรวจรูปแบบได้จะไม่แสดงและสั่งซื้อไม่ได้'
            : 'สถานะปัจจุบัน: ปิด — สินค้า active ทั้งหมดกลับมาแสดงและสั่งซื้อได้ โดยสินค้าจาก Shopee จะถูกจัดลำดับก่อนเมื่อเลือกเรียงแบบ Shopee' }}
        </small>
      </div>
      <p class="tiny muted" style="margin-top:12px">กด “บันทึกการตั้งค่าทั้งหมด” ด้านบนเพื่อให้การเปลี่ยนแปลงมีผล</p>
    </div>

    <!-- TAB 4: HOMEPAGE PROMO GRID (3 | 4 | 6) & SERVICES -->
    <div v-else-if="tab === 'promo'" class="erp-panel">
      <div class="erp-panel__title" style="margin-bottom:14px">การแสดงผลส่วนโปรโมชั่นหน้าแรก (ถัดจากโลโก้ 3 แบรนด์)</div>
      <div class="erp-form-grid erp-form-grid--3">
        <div class="erp-field">
          <label class="erp-label">จำนวนสินค้าโปรโมชั่นต่อ 1 แถว (3, 4 หรือ 6 ชิ้น)</label>
          <select v-model.number="siteForm.promoHomeColumns" class="erp-select">
            <option :value="3">แสดง 3 ชิ้นต่อแถว (การ์ดขนาดใหญ่พรีเมียม)</option>
            <option :value="4">แสดง 4 ชิ้นต่อแถว (มาตรฐานห้างออนไลน์)</option>
            <option :value="6">แสดง 6 ชิ้นต่อแถว (Flash Deal แสดงครบหลายรุ่น)</option>
          </select>
        </div>
        <div class="erp-field">
          <label class="erp-label">จำนวนสินค้าโปรโมชั่นสูงสุดบนหน้าแรก</label>
          <input v-model.number="siteForm.promoHomeLimit" type="number" min="3" max="24" class="erp-input" />
        </div>
        <div class="erp-field" style="justify-content:flex-end">
          <label style="display:flex;align-items:center;gap:8px;cursor:pointer">
            <input v-model="siteForm.promoHomeEnabled" type="checkbox" /> เปิดแสดงส่วนโปรโมชั่นบนหน้าแรก
          </label>
        </div>
      </div>

      <hr style="border:0;border-top:1px solid #e9ebf6;margin:20px 0" />

      <div class="erp-panel__title" style="margin-bottom:14px">บริการเสริมพิเศษ คะแนนสะสม OP Points &amp; การรับประกัน</div>
      <div class="erp-form-grid erp-form-grid--3">
        <div class="erp-field">
          <label class="erp-label">ค่าบริการห่อของขวัญ (บาท · 0 = ห่อฟรี)</label>
          <input v-model.number="siteForm.giftWrapFee" type="number" min="0" class="erp-input" />
        </div>
        <div class="erp-field">
          <label class="erp-label">อัตราการสะสมแต้ม (กี่บาท = 1 OP Point)</label>
          <input v-model.number="siteForm.bahtPerPoint" type="number" min="1" class="erp-input" />
        </div>
        <div class="erp-field">
          <label class="erp-label">ระยะเวลาเปลี่ยน/คืนสินค้า (วัน)</label>
          <input v-model.number="siteForm.returnWindowDays" type="number" min="1" class="erp-input" />
        </div>
        <div class="erp-field">
          <label class="erp-label">ระยะเวลารับประกันศูนย์ไทย (ปี)</label>
          <input v-model.number="siteForm.warrantyYears" type="number" min="1" class="erp-input" />
        </div>
      </div>
    </div>

    <!-- TAB 4: AI ENGINE & API -->
    <div v-else-if="tab === 'ai'" class="erp-panel">
      <div class="erp-panel__head">
        <div>
          <div class="erp-panel__title">ตั้งค่า AI Engine &amp; API Key สำหรับเขียนสินค้า, หน้า CMS และ SEO + ASEO</div>
          <div style="font-size:12px;color:#8a8fb1;margin-top:3px">
            รองรับ OpenRouter, OpenAI, Google Gemini, Anthropic Claude หรือ Custom Endpoint — และมี Built-in Horology AI Engine ภาษาไทยพร้อมใช้งานทันที!
          </div>
        </div>
        <div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap">
          <span class="erp-chip" :class="data?.ai?.hasApiKey ? 'erp-chip--mint' : 'erp-chip--violet'">
            {{ data?.ai?.hasApiKey ? `✓ เชื่อมต่อ API Key แล้ว (${data?.ai?.maskedKey})` : '⚡ โหมด Built-in Horology AI พร้อมใช้งาน' }}
          </span>
          <NuxtLink to="/office/ai" class="erp-btn erp-btn--primary erp-btn--sm">เปิดศูนย์ AI Hub &amp; Hermes 20-Tokens →</NuxtLink>
        </div>
      </div>

      <div class="erp-form-grid">
        <div class="erp-field">
          <label class="erp-label">ผู้ให้บริการ AI (Provider)</label>
          <select v-model="aiForm.provider" class="erp-select">
            <option value="auto">Auto (ตรวจจับอัตโนมัติ / Built-in AI)</option>
            <option value="openrouter">OpenRouter (รองรับทุกรุ่น GPT / Claude / Gemini / DeepSeek)</option>
            <option value="openai">OpenAI (GPT-4o / GPT-4o-mini)</option>
            <option value="google">Google Gemini (gemini-2.0-flash)</option>
            <option value="anthropic">Anthropic Claude (claude-3-5-sonnet)</option>
            <option value="custom">Custom OpenAI-Compatible Endpoint (MNG Flow / Ollama)</option>
          </select>
        </div>
        <div class="erp-field">
          <label class="erp-label">ชื่อโมเดล (Model Name)</label>
          <input v-model="aiForm.model" class="erp-input" placeholder="เช่น openai/gpt-4o-mini หรือ gemini-2.0-flash" />
        </div>
        <div class="erp-field">
          <label class="erp-label">API Key ใหม่ (เว้นว่างได้หากไม่ต้องการเปลี่ยน หรือใช้ Built-in AI)</label>
          <input v-model="aiForm.apiKey" type="password" class="erp-input" placeholder="sk-or-v1-... / sk-..." />
        </div>
        <div class="erp-field">
          <label class="erp-label">Base URL (สำหรับ OpenRouter / OpenAI / Custom Endpoint)</label>
          <input v-model="aiForm.baseUrl" class="erp-input" placeholder="https://openrouter.ai/api/v1" />
        </div>
      </div>

      <div style="margin-top:16px;display:flex;align-items:center;gap:12px;flex-wrap:wrap">
        <button type="button" class="erp-btn erp-btn--violet" :disabled="testingAi" @click="testAiEngine">
          {{ testingAi ? 'กำลังทดสอบ AI...' : '⚡ ทดสอบการสร้างเนื้อหาด้วย AI ทันที' }}
        </button>
        <span v-if="aiTestOutput" style="font-size:12px;color:#0e9f6e;font-weight:600">{{ aiTestOutput }}</span>
      </div>
    </div>

    <!-- TAB 5: MNG WORKSPACE THEME COLOR DOTS & LIVE DB AUDIT -->
    <div v-else-if="tab === 'workspace'" class="erp-panel">
      <div class="erp-panel__head">
        <div>
          <div class="erp-panel__title">🎨 ธีมสีหลักของระบบหลังบ้าน (PlayDigital Accent Theme)</div>
          <div style="font-size:12px;color:#8a8fb1">เลือกสีหลักสำหรับปุ่ม เมนูที่เลือก และปฏิทิน "วันนี้" ตามสไตล์ MNG Workspace</div>
        </div>
      </div>

      <div style="display:flex;gap:12px;flex-wrap:wrap;margin-bottom:20px">
        <button
          v-for="[hex, name] in [
            ['#6C5CE7', 'ม่วง MNG (ค่าเริ่มต้น)'],
            ['#3BA7FF', 'ฟ้าคราม'],
            ['#FF6B9D', 'ชมพูโรส'],
            ['#14B890', 'เขียวมิ้นท์'],
            ['#FF8A3B', 'ส้มอำพัน'],
            ['#4B5ED9', 'น้ำเงินอินดิโก']
          ]"
          :key="hex"
          type="button"
          style="display:inline-flex;align-items:center;gap:8px;padding:8px 14px;border-radius:999px;border:2px solid;background:#ffffff;cursor:pointer;font-family:inherit;font-weight:600;font-size:12.5px"
          :style="{ borderColor: siteForm.erpThemeColor === hex ? hex : '#e9ebf6', color: '#23264d' }"
          @click="siteForm.erpThemeColor = hex"
        >
          <span :style="{ width: '16px', height: '16px', borderRadius: '50%', background: hex, display: 'inline-block' }" />
          <span>{{ name }}</span>
        </button>
      </div>

      <div style="padding:14px 16px;border-radius:14px;background:#f6f7fc;border:1px solid #e9ebf6;margin-bottom:20px;display:flex;justify-content:space-between;align-items:center;gap:12px;flex-wrap:wrap">
        <div>
          <strong>📸 เปิดโหมดปรับภาพสตูดิโออัตโนมัติเป็นค่าเริ่มต้น</strong>
          <div style="font-size:12px;color:#8a8fb1">ปรับพื้นขาวคลีน 1:1 และเพิ่มความคมชัดกระจกแซฟไฟร์อัตโนมัติทุกครั้งที่อัปโหลดรูปสินค้า</div>
        </div>
        <button
          type="button"
          class="switch"
          :class="{ on: siteForm.autoImageEnhance }"
          @click="siteForm.autoImageEnhance = !siteForm.autoImageEnhance"
        />
      </div>

      <div class="erp-panel__head">
        <div>
          <div class="erp-panel__title">🗄 สถานะการเชื่อมต่อฐานข้อมูลสด (Live Database Table Audit)</div>
          <div style="font-size:12px;color:#8a8fb1">
            Driver ปัจจุบัน: <b>{{ dbAudit?.driver?.toUpperCase() || 'JSON' }}</b> · Latency {{ dbAudit?.latencyMs || 2 }} ms
          </div>
        </div>
        <button type="button" class="erp-btn erp-btn--ghost erp-btn--sm" @click="refreshAudit()">🔄 ตรวจสอบตารางสด</button>
      </div>

      <div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(210px,1fr));gap:10px">
        <div
          v-for="m in dbAudit?.modules || []"
          :key="m.entity"
          style="display:flex;justify-content:space-between;align-items:center;padding:10px 14px;border-radius:12px;background:#f6f7fc;border:1px solid #e9ebf6;font-size:12.5px"
        >
          <span>{{ m.ok ? '🟢' : '🔴' }} {{ m.label }}</span>
          <b style="font-family:'JetBrains Mono',monospace;color:var(--violet)">{{ m.rows }}</b>
        </div>
      </div>
    </div>

    <!-- TAB 6: PASSWORD MANAGEMENT & SHOPEE SYNC SECURITY -->
    <div v-else class="erp-panel">
      <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:12px;flex-wrap:wrap;margin-bottom:18px">
        <div>
          <div class="erp-panel__title">🔐 ศูนย์กำหนดรหัสผ่านระบบจัดการเว็บไซต์ &amp; รหัสยืนยันปุ่มดึงข้อมูล Shopee</div>
          <div style="font-size:12.5px;color:#8a8fb1">
            บริหารรหัสผ่านเข้าสู่ระบบหลังบ้านทั้ง 5 บทบาท และรหัสผ่านป้องกันปุ่มดึงข้อมูลสินค้าชุดใหญ่จาก Shopee Official
          </div>
        </div>
        <NuxtLink to="/office/manual" class="erp-btn erp-btn--ghost erp-btn--sm">
          📘 เปิดคู่มือการใช้งานรหัสผ่าน &amp; ระบบหลังบ้าน →
        </NuxtLink>
      </div>

      <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(320px,1fr));gap:16px;margin-bottom:20px">
        <!-- 6.1 Shopee Sync Password Protection -->
        <div style="padding:18px;border-radius:14px;background:#fffaf7;border:1.5px solid #fed7aa">
          <div style="display:flex;justify-content:space-between;align-items:center;gap:10px;margin-bottom:10px">
            <div>
              <strong style="color:#9a3412;font-size:14.5px">🛍 รหัสผ่านปุ่มดึงข้อมูล Shopee เข้าเว็บไซต์</strong>
              <div style="font-size:12px;color:#7c2d12">
                สถานะปัจจุบัน:
                <b>{{ data?.security?.hasCustomSyncPassword ? 'กำหนดรหัสเฉพาะเองแล้ว' : `ค่าเริ่มต้น (${data?.security?.defaultSyncPasswordHint || 'Shopee@2324'})` }}</b>
              </div>
            </div>
            <button
              type="button"
              class="switch"
              :class="{ on: siteForm.requireShopeeSyncPassword }"
              title="เปิด/ปิดการถามรหัสผ่านก่อนดึงข้อมูล Shopee"
              @click="siteForm.requireShopeeSyncPassword = !siteForm.requireShopeeSyncPassword"
            />
          </div>

          <div class="erp-field" style="margin-bottom:10px">
            <label class="erp-label">กำหนดรหัสผ่านยืนยันการดึงข้อมูล Shopee ใหม่ (4 ตัวอักษรขึ้นไป)</label>
            <input
              v-model="securityForm.newSyncPassword"
              type="password"
              class="erp-input"
              placeholder="เว้นว่างหากไม่เปลี่ยน (ค่าเริ่มต้น Shopee@2324)"
            />
          </div>

          <div style="display:flex;gap:8px;flex-wrap:wrap">
            <button type="button" class="erp-btn erp-btn--primary erp-btn--sm" :disabled="saving" @click="saveAllSettings">
              💾 บันทึกตั้งค่ารหัสซิงก์ Shopee
            </button>
            <button
              v-if="data?.security?.hasCustomSyncPassword"
              type="button"
              class="erp-btn erp-btn--ghost erp-btn--sm"
              :disabled="saving"
              @click="resetShopeeSyncPasswordToDefault"
            >
              รีเซ็ตกลับเป็น Shopee@2324
            </button>
          </div>
        </div>

        <!-- 6.2 Change Own Officer Password -->
        <div style="padding:18px;border-radius:14px;background:#f8f7ff;border:1.5px solid #ddd6fe">
          <strong style="color:#4c1d95;font-size:14.5px">🔑 เปลี่ยนรหัสผ่านบัญชีของฉัน ({{ officeAuth.officer.value?.email }})</strong>
          <div style="font-size:12px;color:#6d28d9;margin-bottom:10px">
            บทบาทปัจจุบัน: {{ officeAuth.officer.value?.roleLabelTh }}
          </div>
          <div class="erp-field" style="margin-bottom:8px">
            <input v-model="securityForm.myCurrentPassword" type="password" class="erp-input" placeholder="รหัสผ่านปัจจุบัน" />
          </div>
          <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-bottom:10px">
            <input v-model="securityForm.myNewPassword" type="password" class="erp-input" placeholder="รหัสผ่านใหม่ (6+ ตัว)" />
            <input v-model="securityForm.myConfirmPassword" type="password" class="erp-input" placeholder="ยืนยันรหัสผ่านใหม่" />
          </div>
          <button type="button" class="erp-btn erp-btn--violet erp-btn--sm" :disabled="myPwBusy" @click="saveMyOwnPassword">
            {{ myPwBusy ? 'กำลังบันทึก...' : '🔑 อัปเดตรหัสผ่านบัญชีของฉัน' }}
          </button>
        </div>
      </div>

      <!-- 6.3 Quick Password Configuration for All 5-Role Staff & Dealers -->
      <div class="erp-panel__head">
        <div>
          <div class="erp-panel__title">👥 กำหนดรหัสผ่านใหม่ให้เจ้าหน้าที่และตัวแทนจำหน่ายทั้ง 5 บทบาท</div>
          <div style="font-size:12px;color:#8a8fb1">
            พิมพ์รหัสผ่านใหม่ในช่องด้านขวาของแต่ละบัญชีแล้วกด "ตั้งรหัสใหม่" ได้ทันที (ความยาวอย่างน้อย 6 ตัวอักษร)
          </div>
        </div>
        <NuxtLink to="/office/staff" class="erp-btn erp-btn--ghost erp-btn--sm">+ เพิ่ม/จัดการสิทธิ์เจ้าหน้าที่ →</NuxtLink>
      </div>

      <div class="erp-table-wrap">
        <table class="erp-table">
          <thead>
            <tr>
              <th>รหัส</th>
              <th>ชื่อเจ้าหน้าที่ / ตัวแทนจำหน่าย</th>
              <th>อีเมลสำหรับล็อกอิน (/office/login)</th>
              <th>บทบาท</th>
              <th>กำหนดรหัสผ่านใหม่ทันที</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="u in staffData?.items || []" :key="u.id">
              <td><code>{{ u.dealerCode || u.code }}</code></td>
              <td style="font-weight:600">{{ u.name }}</td>
              <td><code>{{ u.email }}</code></td>
              <td><span class="erp-chip erp-chip--violet">{{ u.roleLabelTh || u.role }}</span></td>
              <td>
                <div style="display:flex;gap:6px;align-items:center;max-width:300px">
                  <input
                    v-model="staffPwMap[u.id]"
                    type="password"
                    class="erp-input"
                    style="padding:6px 10px;font-size:12.5px"
                    placeholder="รหัสผ่านใหม่ (6+ ตัว)"
                  />
                  <button
                    type="button"
                    class="erp-btn erp-btn--primary erp-btn--sm"
                    :disabled="pwBusyId === Number(u.id)"
                    @click="quickSetStaffPassword(u)"
                  >
                    {{ pwBusyId === Number(u.id) ? '...' : 'ตั้งรหัสใหม่' }}
                  </button>
                </div>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>
  </div>
</template>
