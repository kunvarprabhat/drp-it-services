import ContactForm from '@/features/contact-us/components/ContactForm';
import ContactInformation from '@/features/contact-us/components/ContactInformation';

export default function ContactPreview() {
  return (
    <section id="contact" className="bg-white py-20">
      <div className="mx-auto grid max-w-7xl gap-12 px-4 sm:px-6 lg:grid-cols-2 lg:px-8">
        <div className="flex flex-col justify-center">
          <span className="text-xs font-semibold uppercase tracking-wider text-[#e8533d]">
            Let&apos;s Talk
          </span>
          <h2 className="mt-2 text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl">
            Ready to Launch or Upgrade Your Platform?
          </h2>
          <p className="mt-4 text-base leading-relaxed text-slate-600">
            Whether you need a custom web app, workflow automation, cloud setup, or complete
            digital transformation, DRP IT Services is ready to help.
          </p>

          <div className="mt-8">
            <ContactInformation />
          </div>
        </div>

        <ContactForm />
      </div>
    </section>
  );
}
