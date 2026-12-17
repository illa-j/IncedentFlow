import { FooterBrand } from './footer/FooterBrand';
import { FooterLegal } from './footer/FooterLegal';
import { FooterNavigation } from './footer/FooterNavigation';

export function Footer() {
  return (
    <footer className="border-t border-zinc-900/70 bg-canvas">
      <div className="mx-auto grid w-full max-w-[1440px] gap-10 px-5 py-12 sm:px-8 lg:grid-cols-12 lg:gap-8 lg:px-12 lg:py-16">
        <FooterBrand />
        <FooterNavigation />
      </div>

      <FooterLegal />
    </footer>
  );
}
