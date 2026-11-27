import { AuthForm } from "@/components/auth-form";
export default async function Register({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  return <main className="container section"><AuthForm mode="register" nextPath={(await searchParams).next} /></main>;
}
