"use client";
import { useEffect, useState } from "react";
import { useReducedMotion } from "framer-motion";
import { MainMenusGradientCard } from "@/components/eldoraui/animatedcard";
import { ArrowUp } from "lucide-react";
import PremiumHero from "@/components/premium-hero";
import ScrollText from "@/components/kokonutui/scroll-text";
import { ContainerScroll } from "@/components/ui/container-scroll-animation";
import CTA from "@/components/ui/cta";

export default function Home() {
  const [showScrollTop, setShowScrollTop] = useState(false);
  const reduceMotion = useReducedMotion();

  useEffect(() => {
    const handleScroll = () => setShowScrollTop(window.scrollY > 800);
    handleScroll();
    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  const scrollToTop = () => {
    window.scrollTo({ top: 0, behavior: reduceMotion ? "instant" : "smooth" });
  };

  return (
    <div className="relative bg-slate-900">
      <main id="main-content" className="bg-white dark:bg-[#0B0F14] text-foreground pb-0 rounded-b-[2rem] sm:rounded-b-[3rem] overflow-hidden relative z-10">
        <a href="#feature-section" className="sr-only z-50 rounded-lg bg-blue-600 px-4 py-3 text-white focus:not-sr-only focus:fixed focus:left-4 focus:top-4">Skip to features</a>
        {/* Hero Section with Premium Hero */}
        <PremiumHero />

        {/* Platform Demo Section */}
        <section id="platform-demo" aria-labelledby="demo-heading" className="scroll-mt-24 overflow-hidden">
          <ContainerScroll
            titleComponent={
              <div className="mx-auto max-w-2xl space-y-4 px-5">
                <p className="text-xs font-semibold uppercase tracking-[0.18em] text-blue-600 dark:text-blue-400">A closer look</p>
                <h2 id="demo-heading" className="text-balance text-3xl font-semibold leading-tight tracking-tight text-gray-950 dark:text-white sm:text-4xl lg:text-5xl">Experience NearServe in action</h2>
                <p className="text-pretty text-base leading-relaxed text-gray-600 dark:text-gray-400 sm:text-lg">From finding the right worker to following a booking, see how it comes together.</p>
              </div>
            }
            videoSrc="/premium_Hero_section.mp4"
            poster="/mockup_3_dark.png"
            showOnline={false}
            autoplay={false}
            muted={true}
            loop={true}
          >
            <></>
          </ContainerScroll>
        </section>

        {/* Features Section */}
        <section id="feature-section" aria-labelledby="features-heading" className="scroll-mt-24 max-w-6xl mx-auto px-5 py-16 sm:px-8 sm:py-24">
          <div className="text-center mb-10 sm:mb-12">
            <h2 id="features-heading" className="text-3xl sm:text-4xl lg:text-5xl font-semibold tracking-tight text-gray-900 dark:text-white mb-4">
              Platform Features
            </h2>
            <p className="text-base sm:text-lg leading-relaxed text-gray-600 dark:text-gray-400 max-w-2xl mx-auto">
              Everything you need to find local help, manage your work, and keep track of each booking.
            </p>
          </div>

            <div className="grid sm:grid-cols-2 lg:grid-cols-6 gap-4 sm:gap-5">
              {/* Card 1 - Find Work */}
              <div className="min-w-0 lg:col-span-3">
                <MainMenusGradientCard
                  title="Find Work"
                  description="Discover opportunities that match your skills and location preferences with our smart matching system."
                  withArrow={false}
                  circleSize={300}
                >
                  <div className="flex flex-col items-center justify-center h-full gap-4">
                    <div className="text-5xl">
                      <svg
                        xmlns="http://www.w3.org/2000/svg"
                        viewBox="0 0 24 24"
                        className="w-10 h-10"
                        fill="currentColor"
                      >
                        <path d="M14,2.5c0-1.381,1.119-2.5,2.5-2.5s2.5,1.119,2.5,2.5-1.119,2.5-2.5,2.5-2.5-1.119-2.5-2.5Zm9.171,9.658l-2.644-1.322-1.694-2.54c-.958-1.438-2.562-2.296-4.289-2.296-.509,0-1.015,.075-1.5,.223l-3.882,1.181c-.706,.215-1.278,.728-1.569,1.407l-.471,1.098c-.326,.761,.026,1.643,.788,1.97,.761,.327,1.643-.025,1.97-.788l.379-.885,2.585-.786-.751,3.21c-.351,1.5,.339,3.079,1.679,3.84l4.229,2.402v3.627c0,.829,.671,1.5,1.5,1.5s1.5-.671,1.5-1.5v-3.918c0-.897-.484-1.73-1.265-2.174l-3.229-1.834,.834-3.109,.764,1.146c.241,.361,.574,.655,.962,.85l2.763,1.381c.215,.107,.444,.159,.67,.159,.55,0,1.08-.304,1.343-.83,.37-.741,.07-1.642-.671-2.013Zm-9.5,6c-.739-.369-1.641-.069-2.013,.671l-1.5,3c-.37,.741-.07,1.642,.671,2.013,.215,.107,.444,.159,.67,.159,.55,0,1.08-.304,1.343-.83l1.5-3c.37-.741,.07-1.642-.671-2.013Zm-3.78,.461l-.826,1.676c-.566,1.149-1.953,1.629-3.108,1.075l-4.63-2.22c-1.173-.562-1.662-1.975-1.086-3.142l.832-1.689c.568-1.152,1.958-1.63,3.114-1.072l.152,.073,.105-.226c.352-.755,1.251-1.079,2.003-.721l1.582,.751c.745,.354,1.064,1.241,.716,1.988l-.13,.273,.195,.094c1.169,.565,1.654,1.974,1.081,3.139Z" />
                      </svg>
                    </div>
                    <div className="text-lg font-semibold text-black dark:text-white">
                      Opportunity Awaits
                    </div>
                  </div>
                </MainMenusGradientCard>
              </div>

              {/* Card 2 - Get Paid */}
              <div className="min-w-0 lg:col-span-3">
                <MainMenusGradientCard
                  title="Get Paid"
                  description="Fast, reliable payments through trusted gateways. Transparent pricing for every job."
                  withArrow={false}
                  circleSize={300}
                >
                  <div className="flex flex-col items-center justify-center h-full gap-4">
                    <div className="text-5xl">
                      <svg
                        xmlns="http://www.w3.org/2000/svg"
                        viewBox="0 0 24 24"
                        className="w-10 h-10"
                        fill="currentColor"
                      >
                        <path d="M13.053,5.079c.971-.909,2.344-2.36,2.894-3.744,.255-.641-.257-1.335-.947-1.335h-6c-.69,0-1.202,.693-.947,1.335,.55,1.384,1.923,2.835,2.894,3.744C5.569,5.878,1,12.618,1,18c0,3.309,2.691,6,6,6h10c3.309,0,6-2.691,6-6,0-5.382-4.569-12.122-9.947-12.921Zm-2.409,8.682l3.042,.507c1.341,.223,2.315,1.373,2.315,2.733,0,1.654-1.346,3-3,3v1c0,.552-.448,1-1,1s-1-.448-1-1v-1h-.268c-1.068,0-2.063-.574-2.598-1.499-.276-.478-.113-1.089,.365-1.366,.476-.277,1.089-.114,1.366,.365,.178,.308,.511,.5,.867,.5h2.268c.551,0,1-.449,1-1,0-.378-.271-.698-.644-.76l-3.042-.507c-1.341-.223-2.315-1.373-2.315-2.733,0-1.654,1.346-3,3-3v-1c0-.552,.448-1,1-1s1,.448,1,1v1h.268c1.067,0,2.063,.575,2.598,1.5,.276,.478,.113,1.089-.365,1.366-.477,.277-1.089,.114-1.366-.365-.179-.309-.511-.5-.867-.5h-2.268c-.551,0-1,.449-1,1,0,.378,.271,.698,.644,.76Z" />
                      </svg>
                    </div>
                    <div className="text-lg font-semibold text-black dark:text-white">
                      Fast & Reliable Payments
                    </div>
                  </div>
                </MainMenusGradientCard>
              </div>

              {/* Card 3 - Nearby Connections */}
              <div className="min-w-0 lg:col-span-4">
                <MainMenusGradientCard
                  title="Location-Based Matching"
                  description="Connect with workers in your area for quick and efficient hiring with location-based matching."
                  withArrow={false}
                  circleSize={300}
                >
                  <div className="flex flex-col items-center justify-center h-full gap-4">
                    <div className="text-5xl">
                      <svg
                        xmlns="http://www.w3.org/2000/svg"
                        viewBox="0 0 304 432"
                        className="w-10 h-10"
                        fill="currentColor"
                      >
                        <path d="M149 3q62 0 106 43.5T299 152q0 31-15.5 71.5t-37.5 75t-44 65t-37 48.5l-16 17q-6-6-16-18t-35.5-46.5t-45.5-67T16 224T0 152Q0 90 43.5 46.5T149 3zm0 202q22 0 38-15.5t16-37.5t-16-37.5T149 99t-37.5 15.5T96 152t15.5 37.5T149 205z" />
                      </svg>
                    </div>
                    <div className="text-lg font-semibold text-black dark:text-white">
                      Local Opportunities
                    </div>
                  </div>
                </MainMenusGradientCard>
              </div>

              {/* Card 4 - Ratings & Reviews */}
              <div className="min-w-0 lg:col-span-2">
                <MainMenusGradientCard
                  title="Ratings & Reviews"
                  description="Build your reputation and choose trusted partners with transparent feedback."
                  withArrow={false}
                  circleSize={300}
                >
                  <div className="flex flex-col items-center justify-center h-full gap-4">
                    <div className="text-4xl">
                      <svg
                        xmlns="http://www.w3.org/2000/svg"
                        viewBox="0 0 24 24"
                        className="w-8 h-8"
                        fill="currentColor"
                      >
                        <path d="M12 17.27L18.18 21l-1.64-7.03L22 9.24l-7.19-.61L12 2 9.19 8.63 2 9.24l5.46 4.73L5.82 21z" />
                      </svg>
                    </div>
                    <div className="text-base font-semibold text-black dark:text-white">
                      Reputation Matters
                    </div>
                  </div>
                </MainMenusGradientCard>
              </div>

              {/* Card 5 - Verified Profiles */}
              <div className="min-w-0 lg:col-span-2">
                <MainMenusGradientCard
                  title="Detailed Profiles"
                  description="Compare skills, experience, portfolios, and customer reviews before booking."
                  withArrow={false}
                  circleSize={300}
                >
                  <div className="flex flex-col items-center justify-center h-full gap-4">
                    <div className="text-4xl">
                      <svg
                        xmlns="http://www.w3.org/2000/svg"
                        viewBox="0 0 15 15"
                        className="w-8 h-8"
                        fill="currentColor"
                      >
                        <path
                          fillRule="evenodd"
                          d="M0 7.5a7.5 7.5 0 1 1 15 0a7.5 7.5 0 0 1-15 0Zm7.072 3.21l4.318-5.398l-.78-.624l-3.682 4.601L4.32 7.116l-.64.768l3.392 2.827Z"
                          clipRule="evenodd"
                        />
                      </svg>
                    </div>
                    <div className="text-base font-semibold text-black dark:text-white">
                      Skills & Experience
                    </div>
                  </div>
                </MainMenusGradientCard>
              </div>

              {/* Card 6 - Trust & Safety */}
              <div className="min-w-0 lg:col-span-4">
                <MainMenusGradientCard
                  title="Trust & Safety"
                  description="Review worker profiles and keep job progress and payment records in one place."
                  withArrow={false}
                  circleSize={300}
                >
                  <div className="flex flex-col items-center justify-center h-full gap-4">
                    <div className="text-5xl">
                      <svg
                        xmlns="http://www.w3.org/2000/svg"
                        viewBox="0 0 20 24"
                        className="w-10 h-10"
                        fill="currentColor"
                      >
                        <path d="M17 13V3h-7v17.766a22.036 22.036 0 0 0 3.376-2.177l-.048.036Q17 15.751 17 13zm3-12v12a7.15 7.15 0 0 1-.541 2.712l.017-.048a9.968 9.968 0 0 1-1.315 2.37l.018-.026a14.545 14.545 0 0 1-1.827 1.98l-.013.012a21.487 21.487 0 0 1-1.915 1.567l-.062.043q-.906.64-1.89 1.211t-1.398.774t-.664.313a.932.932 0 0 1-.818-.002l.005.002q-.25-.11-.664-.313t-1.398-.774t-1.89-1.211a21.613 21.613 0 0 1-1.996-1.624l.015.014a14.574 14.574 0 0 1-1.815-1.958l-.025-.034a9.813 9.813 0 0 1-1.273-2.277l-.024-.067a7.034 7.034 0 0 1-.523-2.663V1c.008-.549.451-.992.999-1h18.001c.549.008.992.451 1 .999V1z" />
                      </svg>
                    </div>
                    <div className="text-lg font-semibold text-black dark:text-white">
                      Safe & Reliable
                    </div>
                  </div>
                </MainMenusGradientCard>
              </div>
            </div>
        </section>

        {/* How It Works Section */}
        <section id="how-it-works" aria-labelledby="steps-heading" className="scroll-mt-24 max-w-6xl mx-auto px-5 py-16 sm:px-8 sm:py-24">
          <div className="text-center mb-10 sm:mb-12">
            <h2 id="steps-heading" className="text-3xl sm:text-4xl lg:text-5xl font-semibold tracking-tight text-gray-900 dark:text-gray-100 mb-4">
              How It Works
            </h2>
            <p className="text-base sm:text-lg text-gray-600 dark:text-gray-300">
              A clear path from your first profile to your first completed job.
            </p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-10 lg:gap-16 items-center">
            {/* Left side - Scroll Text Animation */}
            <div aria-hidden="true" className="hidden lg:block lg:order-1">
              <ScrollText
                texts={[
                  "Create Profile",
                  "Complete Onboarding",
                  "Get Booked",
                  "Start Work",
                  "Submit Proof",
                  "Payments Processed",
                  "Receive Reviews",
                  "Grow Reputation",
                ]}
                className="h-[400px]"
              />
            </div>

            {/* Right side - Step Cards */}
            <ol className="order-1 lg:order-2 space-y-4">
              <li className="flex items-start gap-4 p-5 sm:gap-5 sm:p-6 bg-white/80 dark:bg-[#0B0F14]/80 rounded-2xl border border-gray-200 dark:border-[#111827] shadow-sm">
                <div className="w-10 h-10 sm:w-12 sm:h-12 bg-gradient-to-br from-blue-600 to-blue-500 rounded-full flex items-center justify-center flex-shrink-0 shadow">
                  <span className="text-xl font-bold text-white">1</span>
                </div>
                <div>
                  <h3 className="text-lg font-semibold leading-snug text-gray-900 dark:text-gray-100 mb-2">
                    Create Profile & Complete Onboarding
                  </h3>
                  <p className="text-sm sm:text-base text-gray-600 dark:text-gray-300 leading-relaxed">
                    Choose a customer or worker profile. Add your details, location and, if you offer services, your skills and rates.
                  </p>
                </div>
              </li>

              <li className="flex items-start gap-4 p-5 sm:gap-5 sm:p-6 bg-white/80 dark:bg-[#0B0F14]/80 rounded-2xl border border-gray-200 dark:border-[#111827] shadow-sm">
                <div className="w-10 h-10 sm:w-12 sm:h-12 bg-gradient-to-br from-blue-600 to-blue-500 rounded-full flex items-center justify-center flex-shrink-0 shadow">
                  <span className="text-xl font-bold text-white">2</span>
                </div>
                <div>
                  <h3 className="text-lg font-semibold leading-snug text-gray-900 dark:text-gray-100 mb-2">
                    Get Booked
                  </h3>
                  <p className="text-sm sm:text-base text-gray-600 dark:text-gray-300 leading-relaxed">
                    Customers can request a booking with local workers — manage bookings and acceptances in-app.
                  </p>
                </div>
              </li>

              <li className="flex items-start gap-4 p-5 sm:gap-5 sm:p-6 bg-white/80 dark:bg-[#0B0F14]/80 rounded-2xl border border-gray-200 dark:border-[#111827] shadow-sm">
                <div className="w-10 h-10 sm:w-12 sm:h-12 bg-gradient-to-br from-blue-600 to-blue-500 rounded-full flex items-center justify-center flex-shrink-0 shadow">
                  <span className="text-xl font-bold text-white">3</span>
                </div>
                <div>
                  <h3 className="text-lg font-semibold leading-snug text-gray-900 dark:text-gray-100 mb-2">
                    Work, Submit Proof & Get Paid
                  </h3>
                  <p className="text-sm sm:text-base text-gray-600 dark:text-gray-300 leading-relaxed">
                    Track the job, submit work photos, and complete checkout after the work is done. Leave a review to share your experience.
                  </p>
                </div>
              </li>
            </ol>
          </div>
        </section>

        {/* CTA Section - Enhanced with Glow Effect */}
        <div className="relative">
          {/* Subtle grid pattern background */}
          <div className="absolute inset-0 bg-[linear-gradient(to_right,#f1f1f1_1px,transparent_1px),linear-gradient(to_bottom,#f1f1f1_1px,transparent_1px)] bg-[size:6rem_4rem] dark:bg-[linear-gradient(to_right,#1f1f1f_1px,transparent_1px),linear-gradient(to_bottom,#1f1f1f_1px,transparent_1px)] opacity-20"></div>

          <CTA
            title="Ready to make your next connection?"
            subtitle={<p className="mx-auto max-w-xl text-base leading-relaxed text-gray-600 dark:text-gray-400 sm:text-lg">Find the help you need or put your skills to work. Create your profile and take the next step.</p>}
            buttons={[
              {
                href: "/onboarding",
                text: "Get started",
                variant: "default",
              },
              {
                href: "/pricing",
                text: "View pricing",
                variant: "outline",
              },
            ]}
            className="border-t border-gray-100 py-16 dark:border-white/5 sm:py-24 md:py-24"
          />
        </div>

        {/* Scroll to Top Button */}
        {showScrollTop && (
          <button
            onClick={scrollToTop}
            className="fixed bottom-6 left-5 z-40 inline-flex size-11 items-center justify-center rounded-full border border-gray-200 bg-white/95 text-gray-700 shadow-md backdrop-blur transition-colors hover:bg-blue-50 hover:text-blue-700 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-blue-500 dark:border-white/15 dark:bg-slate-900/95 dark:text-gray-200 dark:hover:bg-slate-800 sm:left-8"
            aria-label="Back to top"
          >
            <ArrowUp className="size-5" aria-hidden="true" />
          </button>
        )}
      </main>
    </div>
  );
}
