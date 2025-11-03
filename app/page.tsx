import { auth } from '@clerk/nextjs/server';
import { redirect } from 'next/navigation';

export default async function Home() {
  const { userId } = await auth();
  if (userId) redirect('/chat');

  return (
    <main className="flex min-h-screen flex-col items-center justify-center p-24 bg-[#171717] text-white">
      <div className="text-center">
        <h1 className="text-4xl font-bold mb-4">Galaxy.ai ChatGPT Clone</h1>
        <p className="text-lg text-gray-400 mb-8">
          A pixel-perfect ChatGPT clone
        </p>
        <div className="flex gap-4 justify-center">
          <a
            href="/sign-in"
            className="px-6 py-3 bg-white text-black rounded-lg hover:bg-gray-200 transition-colors"
          >
            Sign In
          </a>
          <a
            href="/sign-up"
            className="px-6 py-3 border border-white/20 rounded-lg hover:bg-white/10 transition-colors"
          >
            Sign Up
          </a>
        </div>
        </div>
      </main>
  );
}
