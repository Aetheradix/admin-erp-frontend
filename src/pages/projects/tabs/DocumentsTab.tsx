import { useEffect, useMemo, useState } from 'react';
import { Alert, Avatar, Button, Card, DatePicker, Dropdown, Empty, Form, Input, Modal, Progress, Select, Skeleton, Space, Tag, Tooltip, Upload, message } from 'antd';
import type { MenuProps } from 'antd';
import { CalendarDays, Check, Download, ExternalLink, FilePlus2, Link2, MoreHorizontal, Paperclip, RotateCcw, UploadCloud, UserRound, History, CircleAlert } from 'lucide-react';
import dayjs from 'dayjs';
import type { Project } from '@/types/project';
import { useAuth } from '@/hooks/useAuth';
import { useHasPermission } from '@/hooks/useHasPermission';
import { DOCUMENT_EXTENSIONS, DOCUMENT_MAX_BYTES, DOCUMENT_PHASES, type DocumentPhase, type DocumentStatus, type ProjectDocumentRecord } from '@/features/documents/model/constants';
import { downloadProtectedDocument, uploadDocumentWithProgress, useAttachProjectDocumentLinkMutation, useCreateProjectDocumentV2Mutation, useDeleteCustomProjectDocumentV2Mutation, useGetProjectDocumentsV2Query, useGetProjectDocumentVersionsV2Query } from '@/features/documents/api/documentsApi';
import { Progress as AntProgress } from 'antd';
import { API_URL } from '@/config/env';
import { useAppDispatch } from '@/store/hooks';
import { apiSlice } from '@/store/api/apiSlice';

interface Props { project: Project; documents?: unknown[]; onDocumentsUpdated?: () => void; }
const statusLabels: Record<DocumentStatus, string> = { not_started: 'Not started', in_progress: 'In progress', done: 'Done', not_needed: 'Not needed' };
const statusColors: Record<DocumentStatus, string> = { not_started: 'default', in_progress: 'processing', done: 'success', not_needed: 'warning' };
const startOfToday = dayjs().startOf('day');
const isOverdue = (doc: ProjectDocumentRecord) => ['not_started','in_progress'].includes(doc.status) && Boolean(doc.due_date && dayjs(doc.due_date).isBefore(startOfToday));

export function DocumentsTab({ project }: Props) {
  const { user } = useAuth();
  const dispatch = useAppDispatch();
  const { data: documents = [], isLoading, isError, refetch } = useGetProjectDocumentsV2Query(project.id);
  const [createDocument, { isLoading: isCreating }] = useCreateProjectDocumentV2Mutation();
  const [attachLink, { isLoading: isLinking }] = useAttachProjectDocumentLinkMutation();
  const [deleteCustom] = useDeleteCustomProjectDocumentV2Mutation();
  const canManagePermission = useHasPermission('project.documents.manage');
  const canManage = canManagePermission || project.members.some((m) => m.userId === Number(user?.id) && ['lead','manager'].includes(m.role)) || project.leadUserId === Number(user?.id);
  const [ownerRole, setOwnerRole] = useState<string>();
  const [statusFilter, setStatusFilter] = useState('all');
  const [onlyMine, setOnlyMine] = useState(false);
  const [dialog, setDialog] = useState<'upload'|'link'|'custom'|'assign'|null>(null);
  const [activeDoc, setActiveDoc] = useState<ProjectDocumentRecord | null>(null);
  const [reasonDoc, setReasonDoc] = useState<ProjectDocumentRecord | null>(null);
  const [reason, setReason] = useState('');
  const [progress, setProgress] = useState(0);
  const [form] = Form.useForm();
  const [versionDoc, setVersionDoc] = useState<ProjectDocumentRecord | null>(null);
  const { data: versions = [], isLoading: versionsLoading } = useGetProjectDocumentVersionsV2Query(
    { projectId: project.id, documentId: versionDoc?.id || 0 }, { skip: !versionDoc }
  );

  const done = documents.filter((d) => d.status === 'done').length;
  const openDocs = documents.filter((d) => d.status !== 'not_needed');
  const overdue = documents.filter(isOverdue);
  const filtered = useMemo(() => documents.filter((doc) => {
    if (ownerRole && doc.owner_role !== ownerRole) return false;
    if (onlyMine && Number(doc.assigned_user_id) !== Number(user?.id)) return false;
    if (statusFilter === 'open' && !['not_started','in_progress'].includes(doc.status)) return false;
    if (statusFilter === 'overdue' && !isOverdue(doc)) return false;
    if (['not_started','in_progress','done','not_needed'].includes(statusFilter) && doc.status !== statusFilter) return false;
    return true;
  }), [documents, ownerRole, onlyMine, statusFilter, user?.id]);
  const phases = DOCUMENT_PHASES.map((phase) => {
    const all = documents.filter((doc) => doc.phase === phase.id);
    return { ...phase, all, visible: filtered.filter((doc) => doc.phase === phase.id), done: all.filter((doc) => doc.status === 'done').length, total: all.filter((doc) => doc.status !== 'not_needed').length };
  }).filter((phase) => phase.visible.length > 0);
  const roles = [...new Set(documents.map((doc) => doc.owner_role).filter(Boolean))];
  const memberOptions = project.members.map((m) => ({ value: m.userId, label: m.name, role: m.role }));
  const refreshData = () => { void refetch(); dispatch(apiSlice.util.invalidateTags([{ type: 'ProjectDocuments', id: project.id }])); };

  const setStatus = async (doc: ProjectDocumentRecord, status: DocumentStatus) => {
    if (status === 'not_needed') {
      setReasonDoc(doc); setReason('');
      return;
    }
    try {
      const token = localStorage.getItem('token');
      const response = await fetch(`${API_URL}/projects/${project.id}/documents/${doc.id}/status`, { method: 'PATCH', headers: { 'Content-Type':'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) }, body: JSON.stringify({ status }) });
      if (!response.ok) throw new Error((await response.json()).message || 'Could not update status');
      refreshData();
    } catch (error) { message.error(error instanceof Error ? error.message : 'Could not update status'); }
  };

  const submitUpload = async (file: File) => {
    if (file.size > DOCUMENT_MAX_BYTES) { message.error('Files must be 25 MB or smaller'); return false; }
    if (!DOCUMENT_EXTENSIONS.some((extension) => file.name.toLowerCase().endsWith(extension))) { message.error('Unsupported file format'); return false; }
    if (!activeDoc) return false;
    try { setProgress(0); await uploadDocumentWithProgress(project.id, activeDoc.id, file, setProgress); message.success('Document version uploaded'); setDialog(null); setActiveDoc(null); refreshData(); }
    catch (error) { message.error(error instanceof Error ? error.message : 'Upload failed'); }
    return false;
  };
  const submitLink = async (values: { url: string }) => { if (!activeDoc) return; try { await attachLink({ projectId: project.id, documentId: activeDoc.id, url: values.url }).unwrap(); message.success('External link attached'); setDialog(null); form.resetFields(); setActiveDoc(null); } catch (error) { message.error((error as { data?: { message?: string } })?.data?.message || 'Could not attach link'); } };
  const submitCustom = async (values: { name: string; phase: DocumentPhase; owner_role: string; assigned_user_id?: number; due_date?: dayjs.Dayjs }) => { try { await createDocument({ projectId: project.id, name: values.name, phase: values.phase, owner_role: values.owner_role, assigned_user_id: values.assigned_user_id, due_date: values.due_date?.format('YYYY-MM-DD') }).unwrap(); message.success('Custom document added'); setDialog(null); form.resetFields(); } catch (error) { message.error((error as { data?: { message?: string } })?.data?.message || 'Could not add document'); } };

  if (isLoading) return <div className="space-y-4"><Skeleton active /><Skeleton active /></div>;
  if (isError) return <Card><div className="text-center py-8"><p>Could not load project documents.</p><Button onClick={() => refetch()}>Try again</Button></div></Card>;

  return <div className="space-y-5">
    <div className="grid grid-cols-1 gap-3 min-[420px]:grid-cols-2 lg:grid-cols-4">
      {[['Done', done], ['Overdue', overdue.length], ['Unassigned', openDocs.filter((d) => !d.assigned_user_id).length], ['Waiting on Me', openDocs.filter((d) => Number(d.assigned_user_id) === Number(user?.id)).length]].map(([label, count]) => <Card key={label} size="small" className="rounded-xl"><div className="text-xs text-muted">{label}</div><div className={`text-2xl font-bold ${label === 'Overdue' && count ? 'text-rose-600' : ''}`}>{count}</div></Card>)}
    </div>
    {documents.some((doc) => doc.latest_source_type === 'file' && doc.latest_scan_status === 'not_configured') && <Alert type="warning" showIcon message="Antivirus scanning is not configured" description="Uploaded files are stored privately and validated for type and signature, but have not been antivirus-scanned." />}
    <Card className="rounded-2xl" styles={{ body: { padding: 16 } }}>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div><h2 className="m-0 text-base font-bold">Project documents</h2><p className="m-0 text-xs text-muted">{done} of {openDocs.length} active documents complete · {overdue.length} overdue</p></div>
        {canManage && <Button type="primary" icon={<FilePlus2 size={15} />} onClick={() => { form.resetFields(); setDialog('custom'); }}>Add custom document</Button>}
      </div>
      <Progress percent={openDocs.length ? Math.round(done / openDocs.length * 100) : 0} showInfo={false} className="mt-3" />
      <div className="mt-3 flex flex-wrap gap-2">
        <Select allowClear placeholder="Owner role" value={ownerRole} onChange={setOwnerRole} options={roles.map((value) => ({ value, label: value }))} className="min-w-40" />
        <Select value={statusFilter} onChange={setStatusFilter} className="min-w-40" options={[{value:'all',label:'All statuses'},{value:'open',label:'Open'},{value:'overdue',label:'Overdue'},...Object.entries(statusLabels).map(([value,label])=>({value,label}))]} />
        <Button type={onlyMine ? 'primary' : 'default'} onClick={() => setOnlyMine((value) => !value)}>Only Mine</Button>
      </div>
    </Card>
    {phases.length === 0 ? <Card><Empty description={documents.length ? 'No documents match these filters' : 'No documents have been added to this project'} /></Card> : phases.map((phase) => <Card key={phase.id} className="rounded-2xl" title={<div className="flex items-center gap-3"><span>{phase.label}</span><span className="text-xs text-muted">{phase.done}/{phase.total}</span><div className="w-28"><AntProgress percent={phase.total ? Math.round(phase.done / phase.total * 100) : 0} showInfo={false} size="small" /></div></div>}>
      <div className="divide-y divide-border-subtle">{phase.visible.map((doc) => <DocumentRow key={doc.id} doc={doc} canManage={canManage} project={project} members={memberOptions} onUpload={() => { setActiveDoc(doc); setDialog('upload'); }} onLink={() => { setActiveDoc(doc); form.resetFields(); setDialog('link'); }} onVersions={() => setVersionDoc(doc)} onStatus={setStatus} onDelete={async () => { try { await deleteCustom({ projectId: project.id, documentId: doc.id }).unwrap(); message.success('Custom document removed'); refreshData(); } catch (e) { message.error((e as {data?:{message?:string}})?.data?.message || 'Could not remove document'); } }} onRefresh={refreshData} />)}</div>
    </Card>)}

    <Modal title={`Upload ${activeDoc?.name || 'document'}`} open={dialog === 'upload'} onCancel={() => {setDialog(null);setActiveDoc(null);}} footer={null} destroyOnClose>
      <p className="text-xs text-muted">Upload a new file version (DOCX, XLSX, PPTX, PDF, CSV, PNG, JPG or ZIP; max 25 MB).</p>
      <Upload.Dragger accept={DOCUMENT_EXTENSIONS.join(',')} beforeUpload={submitUpload} maxCount={1} showUploadList={false}><UploadCloud /><p>Click or drag a file here</p></Upload.Dragger>
      {progress > 0 && progress < 100 && <Progress percent={progress} />}
    </Modal>
    <Modal title="Attach external document link" open={dialog === 'link'} onCancel={() => setDialog(null)} onOk={() => form.submit()} confirmLoading={isLinking} destroyOnClose>
      <Form form={form} layout="vertical" onFinish={submitLink}><Form.Item name="url" label="Document URL" rules={[{required:true,message:'Enter a link'},{type:'url',message:'Enter a valid URL'}]}><Input placeholder="https://docs.google.com/..." prefix={<Link2 size={14}/>} /></Form.Item><p className="text-xs text-muted">The link opens in its original application. StartupOS does not read external link contents.</p></Form>
    </Modal>
    <Modal title="Add custom document" open={dialog === 'custom'} onCancel={() => setDialog(null)} onOk={() => form.submit()} confirmLoading={isCreating} destroyOnClose>
      <Form form={form} layout="vertical" onFinish={submitCustom}><Form.Item name="name" label="Document name" rules={[{required:true}]}><Input maxLength={255}/></Form.Item><Form.Item name="phase" label="Phase" initialValue="planning"><Select options={DOCUMENT_PHASES.map((p)=>({value:p.id,label:p.label}))}/></Form.Item><Form.Item name="owner_role" label="Owner role" initialValue="Project Manager"><Input maxLength={120}/></Form.Item><Form.Item name="assigned_user_id" label="Owner"><Select allowClear options={memberOptions}/></Form.Item><Form.Item name="due_date" label="Due date"><DatePicker className="w-full"/></Form.Item></Form>
    </Modal>
    <Modal title={`Versions · ${versionDoc?.name || ''}`} open={Boolean(versionDoc)} onCancel={() => setVersionDoc(null)} footer={null}>
      {versionsLoading ? <Skeleton active/> : versions.length === 0 ? <Empty description="No versions yet"/> : <div className="space-y-2">{versions.map((version) => <div key={version.id} className="flex items-center justify-between gap-2 rounded-lg border p-3"><div><div className="font-semibold">v{version.version_number} · {version.source_type === 'file' ? version.original_file_name : version.platform_label}</div><div className="text-xs text-muted">{version.uploaded_by_name || 'Project member'} · {dayjs(version.created_at).format('MMM D, YYYY h:mm A')} {version.file_size ? `· ${(version.file_size/1024/1024).toFixed(1)} MB` : ''} {version.is_current ? '· Current' : ''}{version.scan_status==='not_configured'?' · Antivirus not configured':version.scan_status==='clean'?' · Scan passed':''}</div></div>{version.source_type==='link' ? <Button icon={<ExternalLink size={14}/>} href={version.external_url!} target="_blank" rel="noopener noreferrer">Open</Button> : <Button icon={<Download size={14}/>} onClick={() => downloadProtectedDocument(`/documents/${version.document_id}/versions/${version.id}/download`,version.original_file_name||'document')}>Download</Button>}</div>)}</div>}
    </Modal>
    <Modal title={`Mark “${reasonDoc?.name}” not needed`} open={Boolean(reasonDoc)} onCancel={() => {setReasonDoc(null);setReason('');}} onOk={async()=>{if(!reason.trim()){message.error('Reason is required');return;} if(reasonDoc){const token=localStorage.getItem('token'); const response=await fetch(`${API_URL}/projects/${project.id}/documents/${reasonDoc.id}/status`,{method:'PATCH',headers:{'Content-Type':'application/json',...(token?{Authorization:`Bearer ${token}`}:{})},body:JSON.stringify({status:'not_needed',reason:reason.trim()})}); if(response.ok){setReasonDoc(null);setReason('');refreshData();} else message.error((await response.json()).message||'Update failed');}}}><Input.TextArea value={reason} onChange={(e)=>setReason(e.target.value)} placeholder="Reason (required)"/></Modal>
  </div>;
}

function DocumentRow({ doc, canManage, project, members, onUpload, onLink, onVersions, onStatus, onDelete, onRefresh }: { doc: ProjectDocumentRecord; canManage: boolean; project: Project; members: {value:number;label:string;role:string}[]; onUpload:()=>void; onLink:()=>void; onVersions:()=>void; onStatus:(doc:ProjectDocumentRecord,status:DocumentStatus)=>void; onDelete:()=>void; onRefresh:()=>void }) {
  const { user }=useAuth();
  const own=Number(doc.assigned_user_id)===Number(user?.id);
  const canEdit=canManage||own;
  const overdue=isOverdue(doc);
  const menuItems: MenuProps['items']=[
    {key:'versions',label:'View versions',icon:<History size={14}/>},
    ...(doc.template_id?[{key:'template',label:'Download template',icon:<Download size={14}/>}]:[]),
    ...(canEdit?[{key:'upload',label:'Upload file',icon:<UploadCloud size={14}/>},{key:'link',label:'Attach link',icon:<Link2 size={14}/>},{key:'assign',label:'Owner & due date',icon:<UserRound size={14}/>},{key:'status',label:doc.status==='done'?'Reopen':'Mark done',icon:doc.status==='done'?<RotateCcw size={14}/>:<Check size={14}/>},{key:'not-needed',label:doc.status==='not_needed'?'Restore document':'Mark not needed'}]:[]),
    ...(canManage&&Boolean(doc.is_custom)?[{key:'delete',label:'Remove custom document',danger:true}]:[]),
  ];
  const handleMenu: MenuProps['onClick']=async({key})=>{
    if(key==='versions')onVersions(); else if(key==='upload')onUpload(); else if(key==='link')onLink(); else if(key==='status')onStatus(doc,doc.status==='done'?'in_progress':'done'); else if(key==='not-needed')onStatus(doc,doc.status==='not_needed'?'not_started':'not_needed'); else if(key==='template'&&doc.template_id){try{await downloadProtectedDocument(`/documents/${doc.id}/template`,`${project.key}-${doc.name}.${String(doc.template_format||'DOCX').toLowerCase()}`);}catch(e){message.error(e instanceof Error?e.message:'Download failed');}} else if(key==='delete')onDelete(); else if(key==='assign'&&canManage){
      Modal.confirm({title:'Owner and due date',content:<AssignmentEditor doc={doc} members={members} projectId={project.id} refresh={onRefresh}/>,okButtonProps:{style:{display:'none'}},cancelText:'Done'});
    }
  };
  return <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 py-3">
    <div className="min-w-0 flex-1"><div className="flex flex-wrap items-center gap-2"><span className="font-semibold text-sm">{doc.name}</span><Tag className="m-0 text-[10px]">{doc.template_id ? `v${doc.template_version || 1}` : 'Custom document'}</Tag><Tag className="m-0 text-[10px]" color={statusColors[doc.status]}>{overdue?'Overdue':statusLabels[doc.status]}</Tag>{overdue&&doc.due_date&&<span className="text-xs text-rose-600"><CircleAlert size={12} className="inline"/> Due {dayjs(doc.due_date).format('MMM D')}</span>}</div>
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted mt-1"><span>{doc.owner_role}</span><span className="inline-flex items-center gap-1"><Avatar size={18} src={doc.assigned_user_image}>{doc.assigned_user_name?.[0]||'?'}</Avatar>{doc.assigned_user_name||'Unassigned'}</span>{doc.milestone_name?<span><CalendarDays size={12} className="inline"/> {doc.milestone_name}</span>:doc.due_date?<span><CalendarDays size={12} className="inline"/> {dayjs(doc.due_date).format('MMM D, YYYY')}</span>:null}{overdue&&<span className="text-rose-600">{doc.working_days_late ?? 0} working days late</span>}{doc.latest_file_name?<span><Paperclip size={12} className="inline"/> {doc.latest_file_name} · v{doc.latest_version_number}</span>:doc.latest_platform_label?<a href={doc.latest_external_url||undefined} target="_blank" rel="noopener noreferrer" className="text-primary"><ExternalLink size={12} className="inline"/> {doc.latest_platform_label}</a>:null}</div></div>
    <Space wrap size="small"><Tooltip title="Upload file"><Button aria-label={`Upload ${doc.name}`} icon={<UploadCloud size={14}/>} disabled={!canEdit} onClick={onUpload}/></Tooltip><Tooltip title="Attach external link"><Button aria-label={`Attach link to ${doc.name}`} icon={<Link2 size={14}/>} disabled={!canEdit} onClick={onLink}/></Tooltip>{doc.template_id&&<Tooltip title="Download template"><Button icon={<Download size={14}/>} onClick={()=>handleMenu({key:'template'} as never)}/></Tooltip>}<Dropdown menu={{items:menuItems,onClick:handleMenu}} trigger={['click']}><Button aria-label={`More actions for ${doc.name}`} icon={<MoreHorizontal size={16}/>} /></Dropdown></Space>
  </div>;
}

function AssignmentEditor({doc,members,projectId,refresh}:{doc:ProjectDocumentRecord;members:{value:number;label:string;role:string}[];projectId:number;refresh:()=>void}){
  const [owner,setOwner]=useState<number|undefined>(doc.assigned_user_id||undefined); const [due,setDue]=useState<dayjs.Dayjs|null>(doc.due_date?dayjs(doc.due_date):null); const [milestone,setMilestone]=useState<number|undefined>(doc.milestone_id||undefined); const [milestones,setMilestones]=useState<{id:number;name:string;target_date?:string}[]>([]);
  useEffect(()=>{const token=localStorage.getItem('token'); fetch(`${API_URL}/milestones?project_id=${projectId}`,{headers:token?{Authorization:`Bearer ${token}`}:{}}).then(r=>r.json()).then(r=>setMilestones(r.data||[])).catch(()=>{});},[projectId]);
  const save=async()=>{const token=localStorage.getItem('token');const r=await fetch(`${API_URL}/projects/${projectId}/documents/${doc.id}/assignment`,{method:'PATCH',headers:{'Content-Type':'application/json',...(token?{Authorization:`Bearer ${token}`}:{})},body:JSON.stringify({assigned_user_id:owner||null,milestone_id:milestone||null,due_date:due?.format('YYYY-MM-DD')||null})}); if(r.ok){message.success('Assignment updated');refresh();} else message.error((await r.json()).message||'Could not update assignment');};
  return <div className="space-y-3 pt-3"><Select allowClear value={owner} onChange={setOwner} placeholder="Owner" options={members.map(m=>({value:m.value,label:m.label}))} className="w-full"/><Select allowClear value={milestone} onChange={setMilestone} placeholder="Link milestone" options={milestones.map(m=>({value:m.id,label:m.name}))} className="w-full"/><DatePicker value={due} onChange={setDue} className="w-full"/><Button type="primary" onClick={save}>Save assignment</Button></div>;
}

export default DocumentsTab;
