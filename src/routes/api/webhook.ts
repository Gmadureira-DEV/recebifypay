import { createServerFn } from '@tanstack/react-start'
import { stripe } from '@/lib/stripe.server'
import { supabaseAdmin } from '@/integrations/supabase/client.server'
import { getWebRequest } from '@tanstack/react-start/server'

export const handleWebhook = createServerFn({ method: 'POST' }).handler(async () => {
  const req = getWebRequest()
  const signature = req?.headers.get('stripe-signature') ?? ''
  const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET!

  if (!signature) return new Response('Missing signature', { status: 400 })
  if (!webhookSecret) return new Response('Webhook secret not configured', { status: 500 })

  try {
    const rawBody = await req!.text()
    const event = stripe.webhooks.constructEvent(rawBody, signature, webhookSecret)

    switch (event.type) {
      case 'checkout.session.completed': {
        const session = event.data.object as any
        const userId = session.metadata?.userId
        const plan = session.metadata?.plan || 'pro'
        if (userId) {
          await supabaseAdmin.from('profiles').update({
            stripe_customer_id: session.customer,
            stripe_subscription_id: session.subscription,
            subscription_status: 'active',
            plan,
            current_plan: plan,
          }).eq('user_id', userId)
        }
        break
      }
      case 'customer.subscription.updated':
      case 'customer.subscription.deleted': {
        const sub = event.data.object as any
        const priceId = sub.items?.data?.[0]?.price?.id
        let plan = 'starter'
        if (priceId === process.env.STRIPE_PRICE_ID_PRO) plan = 'pro'
        else if (priceId === process.env.STRIPE_PRICE_ID_BUSINESS) plan = 'business'
        const active = sub.status === 'active' || sub.status === 'trialing'
        const updateData = {
          stripe_subscription_id: sub.id,
          subscription_status: sub.status,
          plan: active ? plan : 'starter',
          current_plan: active ? plan : 'starter',
        }
        if (sub.metadata?.userId) {
          await supabaseAdmin.from('profiles').update(updateData).eq('user_id', sub.metadata.userId)
        } else {
          await supabaseAdmin.from('profiles').update(updateData).eq('stripe_customer_id', sub.customer)
        }
        break
      }
      case 'invoice.paid':
      case 'invoice.payment_failed': {
        const invoice = event.data.object as any
        if (invoice.subscription) {
          await supabaseAdmin.from('profiles').update({
            subscription_status: event.type === 'invoice.paid' ? 'active' : 'past_due',
          }).eq('stripe_subscription_id', invoice.subscription)
        }
        break
      }
    }

    return new Response(JSON.stringify({ received: true }), {
      status: 200,
      headers: { 'Content-Type': 'application/json' },
    })
  } catch (err: any) {
    return new Response(`Webhook Error: ${err.message}`, { status: 400 })
  }
})