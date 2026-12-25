const API_BASE_URL = 'https://printdesk-backend.onrender.com'

export interface RegisterPayload {
  name: string
  email: string
  mobile: string
  password: string
}

export interface ShopRegisterPayload {
  shop_name: string
  owner_name: string
  email?: string
  mobile: string
  address?: string
  city?: string
  state?: string
  pincode?: string
}

export interface LoginPayload {
  email: string
  password: string
}

export interface AuthResponse {
  message: string
  access_token: string
  token_type: string
  user: {
    id: number
    name: string
    email: string
    mobile_no: string
  }
  shop: {
    id: number
    shop_name: string
    owner_name: string
    status: string
  } | null
}

async function postJson<TRequest, TResponse>(
  path: string,
  body: TRequest,
  token?: string
): Promise<TResponse> {
  const headers: Record<string, string> = { 'Content-Type': 'application/json' }
  if (token) {
    headers.Authorization = `Bearer ${token}`
  }

  const response = await fetch(`${API_BASE_URL}${path}`, {
    method: 'POST',
    headers,
    body: JSON.stringify(body)
  })

  const data = (await response.json().catch(() => ({}))) as { detail?: string } & TResponse

  if (!response.ok) {
    throw new Error(data.detail || 'Something went wrong. Please try again.')
  }

  return data
}

export function registerAccount(payload: RegisterPayload): Promise<AuthResponse> {
  return postJson<RegisterPayload, AuthResponse>('/api/auth/register', payload)
}

export function loginAccount(payload: LoginPayload): Promise<AuthResponse> {
  return postJson<LoginPayload, AuthResponse>('/api/auth/login', payload)
}

export function registerShop(
  payload: ShopRegisterPayload,
  token: string
): Promise<NonNullable<AuthResponse['shop']>> {
  return postJson<ShopRegisterPayload, NonNullable<AuthResponse['shop']>>(
    '/api/shops/register',
    payload,
    token
  )
}

export function updateStoredShop(shop: NonNullable<AuthResponse['shop']>): void {
  const current = getAuthSession()
  if (!current) return
  const updated: AuthResponse = { ...current, shop }
  const serialized = JSON.stringify(updated)
  if (window.localStorage.getItem(SESSION_KEY)) {
    window.localStorage.setItem(SESSION_KEY, serialized)
  } else {
    window.sessionStorage.setItem(SESSION_KEY, serialized)
  }
}

const SESSION_KEY = 'printdesk_auth_session'

export function saveAuthSession(session: AuthResponse, rememberMe: boolean): void {
  const serialized = JSON.stringify(session)
  if (rememberMe) {
    window.localStorage.setItem(SESSION_KEY, serialized)
    window.sessionStorage.removeItem(SESSION_KEY)
  } else {
    window.sessionStorage.setItem(SESSION_KEY, serialized)
    window.localStorage.removeItem(SESSION_KEY)
  }
}

export function getAuthSession(): AuthResponse | null {
  const raw =
    window.localStorage.getItem(SESSION_KEY) ?? window.sessionStorage.getItem(SESSION_KEY)
  if (!raw) return null
  try {
    return JSON.parse(raw) as AuthResponse
  } catch {
    return null
  }
}

export function clearAuthSession(): void {
  window.localStorage.removeItem(SESSION_KEY)
  window.sessionStorage.removeItem(SESSION_KEY)
}

export interface SubscriptionStatus {
  active: boolean
  plan_name: string
  amount_inr: number
  status: string
  expires_at: string | null
  days_remaining: number
}

export interface CreateOrderResponse {
  order_id: string
  amount_paise: number
  currency: string
  key_id: string
  shop_name: string
}

export interface VerifyPaymentPayload {
  razorpay_order_id: string
  razorpay_payment_id: string
  razorpay_signature: string
}

export interface VerifyPaymentResponse {
  success: boolean
  message: string
  subscription: SubscriptionStatus
}

export async function getSubscriptionStatus(token: string): Promise<SubscriptionStatus> {
  const response = await fetch(`${API_BASE_URL}/api/subscription/status`, {
    method: 'GET',
    headers: { Authorization: `Bearer ${token}` }
  })
  const data = (await response.json().catch(() => ({}))) as { detail?: string } & SubscriptionStatus
  if (!response.ok) {
    throw new Error(data.detail || 'Unable to fetch subscription status.')
  }
  return data
}

export function createSubscriptionOrder(token: string): Promise<CreateOrderResponse> {
  return postJson<Record<string, never>, CreateOrderResponse>(
    '/api/subscription/create-order',
    {},
    token
  )
}

export function verifySubscriptionPayment(
  payload: VerifyPaymentPayload,
  token: string
): Promise<VerifyPaymentResponse> {
  return postJson<VerifyPaymentPayload, VerifyPaymentResponse>(
    '/api/subscription/verify-payment',
    payload,
    token
  )
}
