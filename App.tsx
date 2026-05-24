import { Switch, Route } from 'wouter';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { Layout } from './components/Layout';
import { CustomerProvider } from './context/CustomerContext';
import { DepartmentProvider } from './context/DepartmentContext';
import { WorkflowProvider } from './context/WorkflowContext';
import { Dashboard } from './pages/Dashboard';
import { Issues } from './pages/Issues';
import { Regulations } from './pages/Regulations';
import { DocumentUpload } from './pages/DocumentUpload';
import { AuditHistory } from './pages/AuditHistory';
import { AuditLog } from './pages/AuditLog';
import { UserManagement } from './pages/UserManagement';
import { Folders } from './pages/Folders';
import { RiskOverview } from './pages/RiskOverview';
import { Auditor } from './pages/Auditor';
import { KnowledgeBase } from './pages/KnowledgeBase';

const queryClient = new QueryClient();

function NotFound() {
  return (
    <div className="flex items-center justify-center h-64">
      <div className="text-center">
        <h2 className="text-xl font-semibold text-[#F9FAFB]">Seite nicht gefunden</h2>
        <p className="text-[#6B7280] mt-2 text-sm">Diese Seite existiert nicht.</p>
        <a href="/" className="mt-4 inline-block text-[#3B82F6] hover:underline text-sm">Zur Übersicht</a>
      </div>
    </div>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <CustomerProvider>
        <DepartmentProvider>
          <WorkflowProvider>
            <Layout>
              <Switch>
                <Route path="/" component={Dashboard} />
                <Route path="/documents" component={DocumentUpload} />
                <Route path="/audit-trail" component={AuditHistory} />
                <Route path="/audit-log" component={AuditLog} />
                <Route path="/folders" component={Folders} />
                <Route path="/risk" component={RiskOverview} />
                <Route path="/issues" component={Issues} />
                <Route path="/regulations" component={Regulations} />
                <Route path="/users" component={UserManagement} />
                <Route path="/auditor" component={Auditor} />
                <Route path="/knowledge-base" component={KnowledgeBase} />
                <Route component={NotFound} />
              </Switch>
            </Layout>
          </WorkflowProvider>
        </DepartmentProvider>
      </CustomerProvider>
    </QueryClientProvider>
  );
}

export default App;
