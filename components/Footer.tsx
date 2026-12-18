import { GithubIcon, LinkedinIcon, XIcon } from '@/components/ui/BrandIcons';
import { profile } from '@/lib/profile';

const socialLinks = [
  { name: 'GitHub', url: profile.links.github, Icon: GithubIcon },
  { name: 'LinkedIn', url: profile.links.linkedin, Icon: LinkedinIcon },
  { name: 'X', url: profile.links.x, Icon: XIcon },
];

function Footer() {
  const currentYear = new Date().getFullYear();

  return (
    <footer className="border-t border-line">
      {/* Extra bottom padding keeps the social icons clear of the floating "Ask my AI" button */}
      <div className="mx-auto max-w-6xl px-4 pb-28 pt-10 sm:px-6 lg:px-8">
        <div className="flex flex-col items-center justify-between gap-6 sm:flex-row">
          <div className="text-center sm:text-left">
            <p className="text-sm text-muted">&copy; {currentYear} Omar Amine. All rights reserved.</p>
            <p className="mt-1 font-mono text-[11px] text-gray-500">
              Built with Next.js, TypeScript &amp; Tailwind CSS · press <span className="kbd">⌘</span>
              <span className="kbd ml-0.5">K</span> to navigate
            </p>
          </div>

          <div className="flex items-center gap-2">
            {socialLinks.map(({ name, url, Icon }) => (
              <a
                key={name}
                href={url}
                target="_blank"
                rel="noopener noreferrer"
                className="grid h-9 w-9 place-items-center rounded-lg border border-line text-muted transition-colors hover:bg-surface-2 hover:text-fg"
                aria-label={name}
              >
                <Icon className="h-4 w-4" />
              </a>
            ))}
          </div>
        </div>
      </div>
    </footer>
  );
}

export default Footer;
