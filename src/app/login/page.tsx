import { AuthForm } from "@/components/auth-form";
export default async function Login({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  return <main className="auth-page"><div className="auth-intro"><p className="eyebrow">Virar Organics account</p><h2>Your pantry, orders and checkout—kept together.</h2><p>Sign in to complete checkout or revisit your order history.</p></div><AuthForm mode="login" nextPath={(await searchParams).next} /></main>;
}
