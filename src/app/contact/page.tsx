import ContactForm from "@/components/contact/contact-form";
import Headline from "@/components/contact/headline";
import CopyEmail from "@/components/ui/copy-email";
import LocalTime from "@/components/ui/local-time";
import { site } from "@/lib/site";
import css from "@/components/contact/contact.module.css";

export default function ContactPage() {
  return (
    <main id="main" tabIndex={-1} className={css.page}>
      <Headline className={css.top} />
      <div className={css.columns}>
        <ContactForm />
        <aside className={css.aside} aria-label="Other ways to reach me">
          <div>
            <h2>Email</h2>
            <p>
              <a href={`mailto:${site.email}`}>{site.email}</a>
            </p>
            <CopyEmail />
          </div>
          <div>
            <h2>Phone</h2>
            <p>
              <a href={site.phoneHref}>{site.phone}</a>
            </p>
          </div>
          <div>
            <h2>Elsewhere</h2>
            <p>
              <a className="link" href={site.socials.linkedin} target="_blank" rel="noopener noreferrer">
                LinkedIn
              </a>
              ,{" "}
              <a className="link" href={site.socials.github} target="_blank" rel="noopener noreferrer">
                GitHub
              </a>
              ,{" "}
              <a className="link" href={site.resume} download={site.resumeFileName}>
                Résumé
              </a>
            </p>
          </div>
          <div>
            <h2>Where I am</h2>
            <p>
              {site.region}
              <LocalTime />
            </p>
          </div>
        </aside>
      </div>
    </main>
  );
}
