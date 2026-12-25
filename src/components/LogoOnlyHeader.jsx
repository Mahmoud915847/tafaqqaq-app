import './LogoOnlyHeader.css';

// A bare header for pages where the visitor must not be sent anywhere else (e.g. setting the first password from an emailed link):
// just the logo, not a link, and no menu, account or login buttons, whoever happens to be signed in on this browser.
export default function LogoOnlyHeader() {
  return (
    <header className="tq-logo-only">
      <img src="/tafaqqad-logo.svg" alt="تفقّد" draggable="false" />
    </header>
  );
}
