import { Link } from '@tanstack/react-router';
import { Mail } from 'lucide-react';
import { Button } from '@/components/ui/button';
export function CorrespondenceLink({company,supplier,container,order}:{company?:string;supplier?:string;container?:string;order?:string}){const search={...(company?{company}:{}),...(supplier?{supplier}:{}),...(container?{container}:{}),...(order?{order}:{})};return <Button asChild variant="outline" size="sm"><Link to="/m/$module" params={{module:'messages'}} search={search}><Mail/>Correspondence</Link></Button>}
