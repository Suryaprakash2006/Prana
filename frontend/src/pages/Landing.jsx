import { Link } from 'react-router-dom';
import { Stethoscope, User, Building2, Shield, ArrowRight } from 'lucide-react';

const features = [
  {
    title: 'Patient Portal',
    icon: Stethoscope,
    desc: 'Register and log in with your patient ID or Aadhaar. View your generated patient ID.',
    to: '/login'
  },
  {
    title: 'Doctor Portal',
    icon: User,
    desc: 'Register as a doctor with your credentials and specialization. Await hospital verification.',
    to: '/login'
  },
  {
    title: 'Hospital Portal',
    icon: Building2,
    desc: 'Register your hospital with CEA registration number. Manage verification status.',
    to: '/hospital/login'
  },
  {
    title: 'Admin Portal',
    icon: Shield,
    desc: 'Administrator access with a 10-digit admin code (PRANA_ADMIN_CODE).',
    to: '/admin/login'
  }
];

export default function Landing() {
  return (
    <div className="space-y-12">
      <section className="px-4 py-12 sm:px-6 sm:py-20 lg:px-8">
        <div className="max-w-3xl mx-auto text-center">
          <h1 className="text-4xl sm:text-5xl font-bold text-slate-900 tracking-tight mb-6">
            PRANA <span className="text-prana-600">Health Access</span>
          </h1>
          <p className="text-lg text-slate-600 mb-8 max-w-xl mx-auto">
            Prototype stage 1 — patient, doctor, hospital and admin registration, login and portals.
          </p>
          <div className="flex flex-col sm:flex-row gap-3 justify-center">
            <Link to="/login" className="btn-primary">
              Sign in <ArrowRight className="w-4 h-4 ml-1.5" />
            </Link>
            <Link to="/register/patient" className="btn-outline">
              Register as Patient
            </Link>
          </div>
        </div>
      </section>

      <section className="border-y border-slate-200 bg-white">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
          <h2 className="text-center text-xl font-bold text-slate-900 mb-10">Portals</h2>
          <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6">
            {features.map((f) => (
              <div key={f.title} className="card p-6">
                <div className="w-10 h-10 rounded-lg bg-prana-100 flex items-center justify-center text-prana-600 mb-4">
                  <f.icon className="w-5 h-5" />
                </div>
                <h3 className="font-bold text-slate-900 mb-2">{f.title}</h3>
                <p className="text-sm text-slate-600 leading-relaxed">{f.desc}</p>
                <Link
                  to={f.to}
                  className="mt-4 inline-block text-sm font-medium text-prana-600 hover:underline"
                >
                  Go &rarr;
                </Link>
              </div>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
