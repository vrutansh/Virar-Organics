import { AuthForm } from "@/components/auth-form";
export default async function Login({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  return <main className="container section"><AuthForm mode="login" nextPath={(await searchParams).next} /></main>;
}
