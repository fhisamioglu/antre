'use client';

import { useEffect, useState, useCallback } from 'react';
import { useAuth } from '@/hooks/useAuth';
import { adminApi } from '@/lib/api';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Skeleton } from '@/components/ui/skeleton';
import { 
  Search, 
  Filter, 
  Ban, 
  CheckCircle, 
  UserCog,
  ChevronLeft,
  ChevronRight,
  Users,
  Shield,
  Store,
  User,
  MoreHorizontal,
  Mail,
  Building
} from 'lucide-react';

interface UserData {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  role: 'ADMIN' | 'SELLER' | 'BUYER';
  status: 'ACTIVE' | 'SUSPENDED' | 'PENDING';
  kycStatus: 'NOT_SUBMITTED' | 'PENDING' | 'APPROVED' | 'REJECTED';
  createdAt: string;
  _count: {
    listings: number;
  };
}

interface Pagination {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

const roleLabels: Record<string, { label: string; icon: React.ReactNode; color: string }> = {
  ADMIN: { 
    label: 'Yönetici', 
    icon: <Shield className="h-3 w-3" />,
    color: 'bg-purple-100 text-purple-800'
  },
  SELLER: { 
    label: 'Satıcı', 
    icon: <Store className="h-3 w-3" />,
    color: 'bg-blue-100 text-blue-800'
  },
  BUYER: { 
    label: 'Alıcı', 
    icon: <User className="h-3 w-3" />,
    color: 'bg-green-100 text-green-800'
  },
};

const statusLabels: Record<string, { label: string; variant: 'default' | 'secondary' | 'destructive' | 'outline' }> = {
  ACTIVE: { label: 'Aktif', variant: 'default' },
  SUSPENDED: { label: 'Askıya Alındı', variant: 'destructive' },
  PENDING: { label: 'Beklemede', variant: 'outline' },
};

const kycStatusLabels: Record<string, { label: string; color: string }> = {
  NOT_SUBMITTED: { label: 'Bekliyor', color: 'text-muted-foreground' },
  PENDING: { label: 'İnceleniyor', color: 'text-yellow-600' },
  APPROVED: { label: 'Onaylı', color: 'text-green-600' },
  REJECTED: { label: 'Reddedildi', color: 'text-red-600' },
};

export default function AdminUsersPage() {
  const { user: currentUser } = useAuth();
  const [users, setUsers] = useState<UserData[]>([]);
  const [pagination, setPagination] = useState<Pagination>({ page: 1, limit: 10, total: 0, totalPages: 0 });
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [roleFilter, setRoleFilter] = useState<string>('');
  const [statusFilter, setStatusFilter] = useState<string>('');
  
  // Dialog states
  const [selectedUser, setSelectedUser] = useState<UserData | null>(null);
  const [actionType, setActionType] = useState<'suspend' | 'activate' | 'role' | null>(null);
  const [newRole, setNewRole] = useState<string>('');
  const [processing, setProcessing] = useState(false);

  const fetchUsers = useCallback(async () => {
    try {
      setLoading(true);
      const params: Record<string, string> = {
        page: pagination.page.toString(),
        limit: pagination.limit.toString(),
      };
      if (roleFilter) params.role = roleFilter;
      if (statusFilter) params.status = statusFilter;
      
      const data = await adminApi.getUsers(params);
      
      let filteredUsers = data.users || [];
      
      // Client-side search
      if (searchQuery) {
        const query = searchQuery.toLowerCase();
        filteredUsers = filteredUsers.filter(
          (u: UserData) =>
            u.email.toLowerCase().includes(query) ||
            u.firstName.toLowerCase().includes(query) ||
            u.lastName.toLowerCase().includes(query)
        );
      }
      
      setUsers(filteredUsers);
      setPagination(data.pagination || { page: 1, limit: 10, total: 0, totalPages: 0 });
    } catch (error) {
      console.error('Failed to fetch users:', error);
    } finally {
      setLoading(false);
    }
  }, [pagination.page, pagination.limit, roleFilter, statusFilter, searchQuery]);

  useEffect(() => {
    fetchUsers();
  }, [fetchUsers]);

  const handleAction = async () => {
    if (!selectedUser || !actionType) return;
    
    try {
      setProcessing(true);
      
      if (actionType === 'suspend') {
        await adminApi.updateUserStatus(selectedUser.id, 'SUSPENDED');
      } else if (actionType === 'activate') {
        await adminApi.updateUserStatus(selectedUser.id, 'ACTIVE');
      } else if (actionType === 'role') {
        // Note: Role update would need a separate API endpoint
        console.log('Role update:', selectedUser.id, newRole);
      }
      
      setActionType(null);
      setSelectedUser(null);
      setNewRole('');
      fetchUsers();
    } catch (error) {
      console.error('Failed to perform action:', error);
    } finally {
      setProcessing(false);
    }
  };

  const formatDate = (date: string) => {
    return new Date(date).toLocaleDateString('tr-TR');
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Kullanıcı Yönetimi</h1>
          <p className="text-muted-foreground">
            Platform kullanıcılarını görüntüleyin ve yönetin
          </p>
        </div>
      </div>

      {/* Filters */}
      <Card>
        <CardContent className="p-4">
          <div className="flex flex-col gap-4 sm:flex-row">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                placeholder="Kullanıcı ara..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-9"
              />
            </div>
            <Select value={roleFilter} onValueChange={(value) => setRoleFilter(value || '')}>
              <SelectTrigger className="w-full sm:w-[150px]">
                <Filter className="mr-2 h-4 w-4" />
                <SelectValue placeholder="Rol" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="">Tümü</SelectItem>
                <SelectItem value="ADMIN">Yönetici</SelectItem>
                <SelectItem value="SELLER">Satıcı</SelectItem>
                <SelectItem value="BUYER">Alıcı</SelectItem>
              </SelectContent>
            </Select>
            <Select value={statusFilter} onValueChange={(value) => setStatusFilter(value || '')}>
              <SelectTrigger className="w-full sm:w-[150px]">
                <Filter className="mr-2 h-4 w-4" />
                <SelectValue placeholder="Durum" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="">Tümü</SelectItem>
                <SelectItem value="ACTIVE">Aktif</SelectItem>
                <SelectItem value="SUSPENDED">Askıya Alındı</SelectItem>
                <SelectItem value="PENDING">Beklemede</SelectItem>
              </SelectContent>
            </Select>
            <Button variant="outline" onClick={() => { setSearchQuery(''); setRoleFilter(''); setStatusFilter(''); }}>
              Sıfırla
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Users Table */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Users className="h-5 w-5" />
            Kullanıcılar
          </CardTitle>
          <CardDescription>
            Toplam {pagination.total} kullanıcı
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Kullanıcı</TableHead>
                  <TableHead>Rol</TableHead>
                  <TableHead>Durum</TableHead>
                  <TableHead>KYC</TableHead>
                  <TableHead className="text-center">İlan</TableHead>
                  <TableHead>Kayıt Tarihi</TableHead>
                  <TableHead className="text-right">İşlemler</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {loading ? (
                  Array.from({ length: 5 }).map((_, i) => (
                    <TableRow key={i}>
                      <TableCell><Skeleton className="h-4 w-[150px]" /></TableCell>
                      <TableCell><Skeleton className="h-4 w-[80px]" /></TableCell>
                      <TableCell><Skeleton className="h-4 w-[80px]" /></TableCell>
                      <TableCell><Skeleton className="h-4 w-[80px]" /></TableCell>
                      <TableCell><Skeleton className="h-4 w-[50px]" /></TableCell>
                      <TableCell><Skeleton className="h-4 w-[80px]" /></TableCell>
                      <TableCell><Skeleton className="h-8 w-[100px]" /></TableCell>
                    </TableRow>
                  ))
                ) : users.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={7} className="text-center py-8 text-muted-foreground">
                      Kullanıcı bulunamadı
                    </TableCell>
                  </TableRow>
                ) : (
                  users.map((user) => (
                    <TableRow key={user.id}>
                      <TableCell>
                        <div className="flex items-center gap-3">
                          <div className="h-9 w-9 rounded-full bg-primary/10 flex items-center justify-center">
                            <User className="h-4 w-4 text-primary" />
                          </div>
                          <div>
                            <div className="font-medium">{user.firstName} {user.lastName}</div>
                            <div className="text-sm text-muted-foreground flex items-center gap-1">
                              <Mail className="h-3 w-3" />
                              {user.email}
                            </div>
                          </div>
                        </div>
                      </TableCell>
                      <TableCell>
                        <Badge className={roleLabels[user.role]?.color || 'bg-gray-100'}>
                          <span className="flex items-center gap-1">
                            {roleLabels[user.role]?.icon}
                            {roleLabels[user.role]?.label || user.role}
                          </span>
                        </Badge>
                      </TableCell>
                      <TableCell>
                        <Badge variant={statusLabels[user.status]?.variant || 'secondary'}>
                          {statusLabels[user.status]?.label || user.status}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        <span className={kycStatusLabels[user.kycStatus]?.color || 'text-muted-foreground'}>
                          {kycStatusLabels[user.kycStatus]?.label || user.kycStatus}
                        </span>
                      </TableCell>
                      <TableCell className="text-center">
                        {user._count.listings}
                      </TableCell>
                      <TableCell className="text-sm text-muted-foreground">
                        {formatDate(user.createdAt)}
                      </TableCell>
                      <TableCell className="text-right">
                        <div className="flex items-center justify-end gap-2">
                          {user.status === 'ACTIVE' && user.id !== currentUser?.id && (
                            <Button
                              variant="ghost"
                              size="icon"
                              className="text-red-600"
                              onClick={() => {
                                setSelectedUser(user);
                                setActionType('suspend');
                              }}
                              title="Askıya Al"
                            >
                              <Ban className="h-4 w-4" />
                            </Button>
                          )}
                          {user.status === 'SUSPENDED' && (
                            <Button
                              variant="ghost"
                              size="icon"
                              className="text-green-600"
                              onClick={() => {
                                setSelectedUser(user);
                                setActionType('activate');
                              }}
                              title="Aktifleştir"
                            >
                              <CheckCircle className="h-4 w-4" />
                            </Button>
                          )}
                          <Button
                            variant="ghost"
                            size="icon"
                            onClick={() => {
                              setSelectedUser(user);
                              setNewRole(user.role);
                              setActionType('role');
                            }}
                            title="Rol Değiştir"
                          >
                            <UserCog className="h-4 w-4" />
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </div>

          {/* Pagination */}
          {pagination.totalPages > 1 && (
            <div className="flex items-center justify-between mt-4">
              <div className="text-sm text-muted-foreground">
                {pagination.total} kullanıcıdan {(pagination.page - 1) * pagination.limit + 1} - {Math.min(pagination.page * pagination.limit, pagination.total)}
              </div>
              <div className="flex items-center gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setPagination(p => ({ ...p, page: p.page - 1 }))}
                  disabled={pagination.page === 1}
                >
                  <ChevronLeft className="h-4 w-4" />
                </Button>
                <span className="text-sm">
                  Sayfa {pagination.page} / {pagination.totalPages}
                </span>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setPagination(p => ({ ...p, page: p.page + 1 }))}
                  disabled={pagination.page === pagination.totalPages}
                >
                  <ChevronRight className="h-4 w-4" />
                </Button>
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Action Dialog */}
      <Dialog open={!!selectedUser && !!actionType} onOpenChange={() => {
        setSelectedUser(null);
        setActionType(null);
        setNewRole('');
      }}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              {actionType === 'suspend' && 'Kullanıcıyı Askıya Al'}
              {actionType === 'activate' && 'Kullanıcıyı Aktifleştir'}
              {actionType === 'role' && 'Rol Değiştir'}
            </DialogTitle>
            <DialogDescription>
              {selectedUser?.firstName} {selectedUser?.lastName} ({selectedUser?.email})
            </DialogDescription>
          </DialogHeader>
          
          {actionType === 'role' && (
            <div className="space-y-2">
              <label className="text-sm font-medium">Yeni Rol</label>
              <Select value={newRole} onValueChange={(value) => setNewRole(value || '')}>
                <SelectTrigger>
                  <SelectValue placeholder="Rol seçin" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="ADMIN">Yönetici</SelectItem>
                  <SelectItem value="SELLER">Satıcı</SelectItem>
                  <SelectItem value="BUYER">Alıcı</SelectItem>
                </SelectContent>
              </Select>
              <p className="text-sm text-muted-foreground">
                Not: Rol değişikliği için backend API endpointi gereklidir.
              </p>
            </div>
          )}
          
          {actionType === 'suspend' && (
            <p className="text-sm text-muted-foreground">
              Bu kullanıcı askıya alındığında hesabına erişemeyecek ve yeni işlemler yapamayacaktır.
            </p>
          )}
          
          {actionType === 'activate' && (
            <p className="text-sm text-muted-foreground">
              Bu kullanıcı aktifleştirildiğinde hesabına tekrar erişebilecektir.
            </p>
          )}
          
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => {
                setSelectedUser(null);
                setActionType(null);
                setNewRole('');
              }}
            >
              İptal
            </Button>
            <Button
              onClick={handleAction}
              disabled={processing || (actionType === 'role' && !newRole)}
              variant={actionType === 'suspend' ? 'destructive' : 'default'}
            >
              {processing ? 'İşleniyor...' : 
                actionType === 'suspend' ? 'Askıya Al' : 
                actionType === 'activate' ? 'Aktifleştir' : 'Rolü Güncelle'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
