import { useState, useEffect } from 'react';
import { clientApi, OrgNode } from '../../../services/api';
import {
  GitFork,
  Users,
  ChevronDown,
  ChevronRight,
  RefreshCw,
  Briefcase
} from 'lucide-react';

interface NodeCardProps {
  node: OrgNode;
  level: number;
}

function OrgHierarchyNode({ node, level }: NodeCardProps) {
  const [expanded, setExpanded] = useState(true);
  const displayName = (node as any).fullName || node.name || 'Member';
  const children: OrgNode[] = (node as any).directReports || node.subordinates || [];
  const hasSubordinates = children.length > 0;

  return (
    <div className="flex flex-col items-center">
      {/* Node Box */}
      <div
        className={`w-full max-w-[16rem] bg-white border rounded-xl shadow-xs p-4 transition-all hover:shadow-md ${
          level === 0
            ? 'border-emerald-300 ring-2 ring-emerald-500/10'
            : level === 1
            ? 'border-blue-300 ring-1 ring-blue-500/10'
            : level === 2
            ? 'border-purple-200'
            : 'border-slate-200'
        }`}
      >
        <div className="flex items-start justify-between">
          <div className="flex items-center space-x-3">
            <div
              className={`w-9 h-9 rounded-full font-bold flex items-center justify-center text-xs shadow-xs ${
                level === 0
                  ? 'bg-emerald-600 text-white'
                  : level === 1
                  ? 'bg-blue-600 text-white'
                  : level === 2
                  ? 'bg-purple-600 text-white'
                  : 'bg-slate-100 text-slate-700'
              }`}
            >
              {displayName.charAt(0)}
            </div>
            <div>
              <h4 className="text-xs font-bold text-slate-900 leading-tight">{displayName}</h4>
              <p className="text-[11px] text-slate-500 font-mono mt-0.5">{node.employeeId}</p>
            </div>
          </div>
          {hasSubordinates && (
            <button
              onClick={() => setExpanded(!expanded)}
              className="p-1 rounded-md text-slate-400 hover:text-slate-600 hover:bg-slate-100"
            >
              {expanded ? <ChevronDown className="w-3.5 h-3.5" /> : <ChevronRight className="w-3.5 h-3.5" />}
            </button>
          )}
        </div>

        <div className="mt-3 pt-2.5 border-t border-slate-100 flex items-center justify-between text-[11px]">
          <span className="flex items-center text-slate-600 font-medium">
            <Briefcase className="w-3 h-3 mr-1 text-slate-400" />
            {node.designation}
          </span>
          <span className="text-[10px] bg-slate-50 text-slate-600 px-1.5 py-0.5 rounded border border-slate-200/60">
            {node.department}
          </span>
        </div>

        {hasSubordinates && (
          <div className="mt-2 text-[10px] text-slate-400 flex items-center">
            <Users className="w-3 h-3 mr-1 text-emerald-600" />
            <span>{children.length} Direct Reports</span>
          </div>
        )}
      </div>

      {/* Children branches */}
      {hasSubordinates && expanded && (
        <div className="relative pt-6">
          {/* Vertical line connecting parent to branch bus */}
          <div className="absolute top-0 left-1/2 w-0.5 h-6 bg-slate-300 -translate-x-1/2" />

          {/* Children container */}
          <div className="flex items-start justify-center gap-8 relative">
            {/* Horizontal branch line spanning children if multiple */}
            {children.length > 1 && (
              <div className="absolute top-0 left-32 right-32 h-0.5 bg-slate-300" />
            )}

            {children.map((sub) => (
              <div key={sub.employeeId} className="relative flex flex-col items-center">
                {/* Vertical line from bus to child */}
                <div className="w-0.5 h-6 bg-slate-300 -mt-6 mb-0" />
                <OrgHierarchyNode node={sub} level={level + 1} />
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

export default function OrgStructurePage() {
  const [treeData, setTreeData] = useState<OrgNode[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchTree = async () => {
    try {
      setLoading(true);
      const res = await clientApi.getOrgTree();
      if (res.data.data) {
        setTreeData(res.data.data);
      }
    } catch (err: any) {
      console.error('Failed to load org tree:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchTree();
  }, []);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-slate-900 tracking-tight">Organization Hierarchy Tree</h2>
          <p className="text-xs text-slate-500 mt-1">
            Visual organizational structure with reporting managers and hierarchical teams.
          </p>
        </div>
        <button
          onClick={() => fetchTree()}
          className="inline-flex items-center space-x-2 px-3 py-2 text-xs font-semibold text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 rounded-lg transition-colors"
        >
          <RefreshCw className="w-3.5 h-3.5 text-slate-500" />
          <span>Reload Hierarchy</span>
        </button>
      </div>

      <div className="bg-white rounded-xl border border-slate-200/80 shadow-xs p-6 overflow-x-auto min-h-[500px] flex items-center justify-center">
        {loading ? (
          <div className="text-center text-slate-400 py-12">
            <RefreshCw className="w-6 h-6 animate-spin mx-auto mb-2 text-emerald-600" />
            <p className="text-xs">Computing org tree relationships...</p>
          </div>
        ) : treeData.length === 0 ? (
          <div className="text-center text-slate-400 py-12">
            <GitFork className="w-8 h-8 mx-auto mb-2 text-slate-300" />
            <p className="text-sm font-semibold text-slate-700">No Hierarchy Roots Found</p>
            <p className="text-xs text-slate-400 mt-1">
              Add employees with or without reporting managers to generate the org tree.
            </p>
          </div>
        ) : (
          <div className="flex items-start justify-center gap-12 py-8">
            {treeData.map((rootNode) => (
              <OrgHierarchyNode key={rootNode.employeeId} node={rootNode} level={0} />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
