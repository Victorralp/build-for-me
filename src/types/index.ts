// User and Project Types
export interface User {
  id: string;
  email: string;
  role: 'contractor' | 'homeowner';
  name: string;
  profileImage?: string;
}

export interface Project {
  id: string;
  title: string;
  description: string;
  status: 'active' | 'completed' | 'on-hold' | 'cancelled';
  contractorId: string;
  homeownerId: string;
  createdAt: Date;
  updatedAt: Date;
  nextMilestone?: Milestone;
  milestones: Milestone[];
}

export interface Milestone {
  id: string;
  title: string;
  description: string;
  dueDate: Date;
  status: 'pending' | 'in-progress' | 'completed';
  completedAt?: Date;
  reports: MilestoneReport[];
}

export interface MilestoneReport {
  id: string;
  title: string;
  description: string;
  completedAt: Date;
  photos: ProjectPhoto[];
  status: 'submitted' | 'approved' | 'rejected';
  notes?: string;
}

export interface ProjectPhoto {
  id: string;
  url: string;
  caption: string;
  uploadedAt: Date;
  filePath: string;
}

export interface Expense {
  id: string;
  category: string;
  amount: number;
  description: string;
  receiptUrl?: string;
  receiptPath?: string;
  submittedAt: Date;
  status: 'pending' | 'approved' | 'rejected';
}

export interface PaymentRequest {
  id: string;
  amount: number;
  description: string;
  submittedAt: Date;
  status: 'pending' | 'approved' | 'rejected';
  approvedAt?: Date;
  approvedBy?: string;
  reason?: string;
}

export interface Message {
  id: string;
  senderId: string;
  content: string;
  type: 'text' | 'photo' | 'document';
  attachments?: Attachment[];
  timestamp: Date;
  readBy: string[];
}

export interface Attachment {
  id: string;
  type: 'photo' | 'document';
  url: string;
  filePath: string;
  name: string;
  size: number;
}

export interface Conversation {
  id: string;
  projectId: string;
  participants: string[];
  lastMessage?: Message;
  updatedAt: Date;
  unreadCount: { [userId: string]: number };
}

export interface Notification {
  id: string;
  userId: string;
  type: 'message' | 'payment_request' | 'milestone_report' | 'expense_submitted';
  title: string;
  message: string;
  data: any;
  read: boolean;
  createdAt: Date;
}

// Form Types
export interface MilestoneReportForm {
  title: string;
  description: string;
  photos: File[];
}

export interface ExpenseForm {
  category: string;
  amount: number;
  description: string;
  receipt?: File;
}

export interface PaymentRequestForm {
  amount: number;
  description: string;
}

export interface MessageForm {
  content: string;
  attachments: File[];
}

// Component Props Types
export interface DashboardProjectCardProps {
  project: Project;
  onViewProject: (projectId: string) => void;
  onSubmitReport: (projectId: string) => void;
  onRequestPayment: (projectId: string) => void;
}

export interface ExpenseFormProps {
  projectId: string;
  onSubmit: (expense: ExpenseForm) => void;
  onCancel: () => void;
}

export interface PaymentRequestModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (request: PaymentRequestForm) => void;
  projectId: string;
}

export interface MessagingPanelProps {
  projectId: string;
  contractorId: string;
  homeownerId: string;
}

export interface NotificationToastProps {
  notification: Notification;
  onClose: () => void;
}
