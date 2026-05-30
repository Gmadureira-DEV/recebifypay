import { createServerFn } from '@tanstack/react-start'
import { stripe } from '@/lib/stripe.server'
import { supabaseAdmin } from '@/integrations/supabase/client.server'
import { getWebRequest } from '@tanstack/react-start/server'

export const createCheckout = createServerFn({ method: 'POST' })
  .validator((data: { priceId: string; plan: string }) => data)
  .handler(async ({ data }) => {
    const req = getWebRequest()
    const authHeader = req?.headers.get('authorization') ?? ''
    const token = authHeader.replace('Bearer ', '')
    if (!token) throw new Error('Unauthorized')

    const { data: { user }, error: authError } = await supabaseAdmin.auth.getUser(token)
    if (authError || !user) throw new Error('Unauthorized')

    const { data: profile } = await supabaseAdmin
      .from('profiles')
      .select('stripe_customer_id, email')
      .eq('user_id', user.id)
      .maybeSingle()

    let customerId = profile?.stripe_customer_id
    if (!customerId) {
      const customer = await stripe.customers.create({
        email: profile?.email ?? user.email ?? '',
        metadata: { userId: user.id },
      })
      customerId = customer.id
      await supabaseAdmin
        .from('profiles')
        .update({ stripe_customer_id: customerId })
        .eq('user_id', user.id)
    }

    const session = await stripe.checkout.sessions.create({
      customer: customerId,
      mode: 'subscription',
      line_items: [{ price: data.priceId, quantity: 1 }],
      success_url: `${process.env.VITE_APP_URL}/dashboard?checkout=success`,
      cancel_url: `${process.env.VITE_APP_URL}/planos?checkout=cancelled`,
      metadata: { userId: user.id, plan: data.plan },
    })

    return { url: session.url }
  })
