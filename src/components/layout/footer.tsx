import CopyEmail from "@/components/ui/copy-email";
import LocalTime from "@/components/ui/local-time";
import { site } from "@/lib/site";
import css from "./footer.module.css";

/** The last line of the page: where he is, and every other way to reach him. */
export default function Footer() {
  return (
    <footer className={css.footer}>
      <p>
        {site.name}, {site.region}
        <LocalTime />
      </p>
      <ul>
        <li>
          <CopyEmail />
        </li>
        <li>
          <a href={site.phoneHref}>{site.phone}</a>
        </li>
        <li>
          <a href={site.socials.linkedin} target="_blank" rel="noopener noreferrer">
            LinkedIn
          </a>
        </li>
        <li>
          <a href={site.socials.github} target="_blank" rel="noopener noreferrer">
            GitHub
          </a>
        </li>
        <li>
          <a href={site.resume} download={site.resumeFileName}>
            Résumé
          </a>
        </li>
      </ul>
    </footer>
  );
}
