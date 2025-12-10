import {
  collection,
  doc,
  getDocs,
  getDoc,
  addDoc,
  updateDoc,
  query,
  where,
  orderBy,
  Timestamp,
  serverTimestamp,
} from 'firebase/firestore';
import { ref, uploadBytes, getDownloadURL } from 'firebase/storage';
import { db, storage } from './firebase';
import { Project, MilestoneReport, Expense, PaymentRequest, Message } from '../types';

export class ProjectService {
  // Get projects assigned to a contractor
  static async getContractorProjects(contractorId: string): Promise<Project[]> {
    try {
      const q = query(
        collection(db, 'projects'),
        where('contractorId', '==', contractorId),
        orderBy('updatedAt', 'desc')
      );
      
      const querySnapshot = await getDocs(q);
      const projects: Project[] = [];
      
      querySnapshot.forEach((doc) => {
        const data = doc.data();
        projects.push({
          id: doc.id,
          title: data.title,
          description: data.description,
          status: data.status,
          contractorId: data.contractorId,
          homeownerId: data.homeownerId,
          createdAt: data.createdAt.toDate(),
          updatedAt: data.updatedAt.toDate(),
          nextMilestone: data.nextMilestone,
          milestones: data.milestones?.map((m: any) => ({
            ...m,
            dueDate: m.dueDate.toDate(),
            completedAt: m.completedAt?.toDate(),
          })) || [],
        });
      });
      
      return projects;
    } catch (error) {
      console.error('Error fetching contractor projects:', error);
      throw error;
    }
  }

  // Upload file to Firebase Storage
  static async uploadFile(file: File, path: string): Promise<string> {
    try {
      const storageRef = ref(storage, path);
      const snapshot = await uploadBytes(storageRef, file);
      const downloadURL = await getDownloadURL(snapshot.ref);
      return downloadURL;
    } catch (error) {
      console.error('Error uploading file:', error);
      throw error;
    }
  }

  // Submit milestone completion report
  static async submitMilestoneReport(
    projectId: string,
    milestoneId: string,
    report: {
      title: string;
      description: string;
      photos: File[];
    }
  ): Promise<void> {
    try {
      const projectRef = doc(db, 'projects', projectId);
      const projectSnap = await getDoc(projectRef);
      
      if (!projectSnap.exists()) {
        throw new Error('Project not found');
      }

      const projectData = projectSnap.data();
      const milestones = projectData.milestones || [];
      const milestoneIndex = milestones.findIndex((m: any) => m.id === milestoneId);
      
      if (milestoneIndex === -1) {
        throw new Error('Milestone not found');
      }

      // Upload photos
      const uploadedPhotos = await Promise.all(
        report.photos.map(async (photo, index) => {
          const path = `projects/${projectId}/milestones/${milestoneId}/reports/${Date.now()}_${index}`;
          const url = await this.uploadFile(photo, path);
          return {
            id: Date.now().toString() + index,
            url,
            caption: '',
            uploadedAt: new Date(),
            filePath: path,
          };
        })
      );

      const milestoneReport: MilestoneReport = {
        id: Date.now().toString(),
        title: report.title,
        description: report.description,
        completedAt: new Date(),
        photos: uploadedPhotos,
        status: 'submitted',
      };

      // Add report to milestone
      milestones[milestoneIndex].reports = milestones[milestoneIndex].reports || [];
      milestones[milestoneIndex].reports.push(milestoneReport);
      milestones[milestoneIndex].status = 'completed';

      // Update project
      await updateDoc(projectRef, {
        milestones,
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      console.error('Error submitting milestone report:', error);
      throw error;
    }
  }

  // Submit expense
  static async submitExpense(
    projectId: string,
    expense: {
      category: string;
      amount: number;
      description: string;
      receipt?: File;
    }
  ): Promise<void> {
    try {
      let receiptData = {};
      
      if (expense.receipt) {
        const path = `projects/${projectId}/expenses/receipts/${Date.now()}_${expense.receipt.name}`;
        const url = await this.uploadFile(expense.receipt, path);
        receiptData = {
          receiptUrl: url,
          receiptPath: path,
        };
      }

      const expenseData = {
        ...expense,
        ...receiptData,
        submittedAt: serverTimestamp(),
        status: 'pending',
        projectId,
      };

      await addDoc(collection(db, 'expenses'), expenseData);
    } catch (error) {
      console.error('Error submitting expense:', error);
      throw error;
    }
  }

  // Submit payment request
  static async submitPaymentRequest(
    projectId: string,
    request: {
      amount: number;
      description: string;
    }
  ): Promise<void> {
    try {
      const paymentRequestData = {
        ...request,
        submittedAt: serverTimestamp(),
        status: 'pending',
        projectId,
      };

      await addDoc(collection(db, 'paymentRequests'), paymentRequestData);
    } catch (error) {
      console.error('Error submitting payment request:', error);
      throw error;
    }
  }

  // Send message
  static async sendMessage(
    projectId: string,
    message: {
      senderId: string;
      content: string;
      attachments?: File[];
    }
  ): Promise<void> {
    try {
      let attachments: any[] = [];
      
      if (message.attachments && message.attachments.length > 0) {
        attachments = await Promise.all(
          message.attachments.map(async (file, index) => {
            const path = `projects/${projectId}/messages/${Date.now()}_${index}_${file.name}`;
            const url = await this.uploadFile(file, path);
            return {
              id: Date.now().toString() + index,
              type: file.type.startsWith('image/') ? 'photo' : 'document',
              url,
              filePath: path,
              name: file.name,
              size: file.size,
            };
          })
        );
      }

      const messageData = {
        senderId: message.senderId,
        content: message.content,
        type: attachments.length > 0 ? (attachments[0].type === 'photo' ? 'photo' : 'document') : 'text',
        attachments: attachments.length > 0 ? attachments : null,
        timestamp: serverTimestamp(),
        readBy: [message.senderId],
      };

      // Add message to project
      const messagesRef = collection(db, 'projects', projectId, 'messages');
      await addDoc(messagesRef, messageData);

      // Update project's updatedAt
      const projectRef = doc(db, 'projects', projectId);
      await updateDoc(projectRef, {
        updatedAt: serverTimestamp(),
      });

      // Create notification for the recipient
      const projectSnap = await getDoc(projectRef);
      if (projectSnap.exists()) {
        const projectData = projectSnap.data();
        const recipientId = message.senderId === projectData.contractorId 
          ? projectData.homeownerId 
          : projectData.contractorId;

        await addDoc(collection(db, 'notifications'), {
          userId: recipientId,
          type: 'message',
          title: 'New Message',
          message: `New message in project: ${projectData.title}`,
          data: { projectId, senderId: message.senderId },
          read: false,
          createdAt: serverTimestamp(),
        });
      }
    } catch (error) {
      console.error('Error sending message:', error);
      throw error;
    }
  }

  // Mark message as read
  static async markMessageAsRead(projectId: string, messageId: string, userId: string): Promise<void> {
    try {
      const messageRef = doc(db, 'projects', projectId, 'messages', messageId);
      const messageSnap = await getDoc(messageRef);
      
      if (messageSnap.exists()) {
        const messageData = messageSnap.data();
        const readBy = messageData.readBy || [];
        
        if (!readBy.includes(userId)) {
          readBy.push(userId);
          await updateDoc(messageRef, { readBy });
        }
      }
    } catch (error) {
      console.error('Error marking message as read:', error);
      throw error;
    }
  }

  // Get project messages
  static async getProjectMessages(projectId: string): Promise<Message[]> {
    try {
      const q = query(
        collection(db, 'projects', projectId, 'messages'),
        orderBy('timestamp', 'asc')
      );
      
      const querySnapshot = await getDocs(q);
      const messages: Message[] = [];
      
      querySnapshot.forEach((doc) => {
        const data = doc.data();
        messages.push({
          id: doc.id,
          senderId: data.senderId,
          content: data.content,
          type: data.type,
          attachments: data.attachments,
          timestamp: data.timestamp.toDate(),
          readBy: data.readBy || [],
        });
      });
      
      return messages;
    } catch (error) {
      console.error('Error fetching project messages:', error);
      throw error;
    }
  }

  // Mark notification as read
  static async markNotificationAsRead(notificationId: string): Promise<void> {
    try {
      const notificationRef = doc(db, 'notifications', notificationId);
      await updateDoc(notificationRef, { read: true });
    } catch (error) {
      console.error('Error marking notification as read:', error);
      throw error;
    }
  }

  // Get user notifications
  static async getUserNotifications(userId: string) {
    try {
      const q = query(
        collection(db, 'notifications'),
        where('userId', '==', userId),
        orderBy('createdAt', 'desc')
      );
      
      const querySnapshot = await getDocs(q);
      const notifications: any[] = [];
      
      querySnapshot.forEach((doc) => {
        const data = doc.data();
        notifications.push({
          id: doc.id,
          ...data,
          createdAt: data.createdAt.toDate(),
        });
      });
      
      return notifications;
    } catch (error) {
      console.error('Error fetching user notifications:', error);
      throw error;
    }
  }
}
