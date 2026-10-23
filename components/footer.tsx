import StickyFooterContent from "./sticky-footer-content";
import { StickyFooter } from "./ui/sticky-footer";

export default function Footer() {
  return (
    <footer>
      <StickyFooter heightValue="clamp(30rem, 58svh, 38rem)" className="text-white">
        <StickyFooterContent />
      </StickyFooter>
    </footer>
  );
}
