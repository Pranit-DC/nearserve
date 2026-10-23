import React from "react";
import { ArrowRight } from "lucide-react";

export default function StickyFooterContent() {
  return (
    <div className="bg-slate-900 px-5 pt-10 pb-24 sm:px-8 sm:pb-10 lg:px-12 h-full w-full flex flex-col justify-end text-white">
      <Nav />
      <Section2 />
    </div>
  );
}

const Section2 = () => {
  return (
    <div className="flex flex-col gap-6 sm:flex-row sm:justify-between sm:items-end">
      <p className="text-[14vw] md:text-[10vw] leading-[0.8] mt-10 font-bold">
        NearServe
      </p>
      <p className="text-xs leading-relaxed text-slate-400 sm:text-sm">©{new Date().getFullYear()} NearServe. All rights reserved.</p>
    </div>
  );
};

const Nav = () => {
  return (
    <div className="flex flex-wrap gap-12 md:gap-20 mb-8">
      <div className="flex flex-col gap-2">
        <h3 className="mb-2 uppercase text-slate-400 font-semibold">
          Platform
        </h3>
        <MenuAnimationItem text="Find Workers" href="/onboarding" />
        <MenuAnimationItem text="Post Jobs" href="/onboarding" />
        <MenuAnimationItem text="Pricing" href="/pricing" />
      </div>

      <div className="flex flex-col gap-2">
        <h3 className="mb-2 uppercase text-slate-400 font-semibold">Support</h3>
        <MenuAnimationItem text="Help Center" href="/help" />
        <MenuAnimationItem text="Contact Us" href="/help" />
      </div>
    </div>
  );
};

const MenuAnimationItem = ({ text, href }: { text: string; href?: string }) => {
  const link = href ?? "#";
  return (
    <a
      href={link}
      className="group flex items-center gap-2 overflow-hidden no-underline"
    >
      <ArrowRight className="size-4 -translate-x-full text-white opacity-0 transition-all duration-300 ease-out group-hover:translate-x-0 group-hover:text-blue-400 group-hover:opacity-100" />
      <span className="z-10 -translate-x-6 cursor-pointer text-white transition-transform duration-300 ease-out group-hover:translate-x-0 group-hover:text-blue-400">
        {text}
      </span>
    </a>
  );
};
