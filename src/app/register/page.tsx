import { AuthForm } from "@/components/auth-form";
export default async function Register({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  return <main className="auth-page"><div className="auth-intro"><p className="eyebrow">A simpler pantry</p><h2>Create your Virar Organics account.</h2><p>Browse freely, save your basket and sign in only when you are ready to checkout.</p></div><AuthForm mode="register" nextPath={(await searchParams).next} /></main>;
}
