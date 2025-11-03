import { SignIn } from '@clerk/nextjs';

export default function SignInPage() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-[#0a0a0a] p-4 sm:p-6 lg:p-8">
      <div className="w-full max-w-md">
        <SignIn 
          appearance={{
            elements: {
              rootBox: 'mx-auto',
              card: 'bg-transparent shadow-none border-none',
              cardBox: 'bg-transparent',
              headerTitle: 'text-white text-xl sm:text-2xl font-semibold',
              headerSubtitle: 'text-white/80 text-sm sm:text-base',
              socialButtonsBlockButton: 'text-white bg-white/10 hover:bg-white/20 border border-white/20 text-sm sm:text-base',
              socialButtonsBlockButtonText: 'text-white',
              dividerLine: 'bg-white/20',
              dividerText: 'text-white/60',
              formButtonPrimary: 'text-black bg-white hover:bg-white/90 text-sm sm:text-base px-4 py-2 font-medium',
              formFieldInput: 'text-white bg-white/5 border-white/20 text-sm sm:text-base placeholder:text-white/40',
              formFieldLabel: 'text-white/90 text-sm sm:text-base',
              formFieldSuccessText: 'text-green-400 text-sm sm:text-base',
              formFieldErrorText: 'text-red-400 text-sm sm:text-base',
              identityPreviewText: 'text-white text-sm sm:text-base',
              identityPreviewEditButton: 'text-white/80 hover:text-white text-sm sm:text-base',
              footerActionLink: 'text-white hover:text-white/80 text-sm sm:text-base',
              footerActionText: 'text-white/60 text-sm sm:text-base',
              footer: 'bg-transparent',
            },
            variables: {
              colorText: '#ffffff',
              colorTextSecondary: 'rgba(255, 255, 255, 0.8)',
              colorInputText: '#ffffff',
              colorInputBackground: 'rgba(255, 255, 255, 0.05)',
              colorBackground: 'transparent',
              colorPrimary: '#ffffff',
            },
          }}
        />
      </div>
    </div>
  );
}

