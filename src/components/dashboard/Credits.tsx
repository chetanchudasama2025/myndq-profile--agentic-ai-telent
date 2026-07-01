import React, { useState, useEffect } from 'react';
import { Button } from '../ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../ui/card';
import { Badge } from '../ui/badge';
import { Alert, AlertDescription } from '../ui/alert';
import {
  CreditCard,
  DollarSign,
  Phone,
  CheckCircle,
  Clock,
  ArrowLeft,
  Loader2,
  Info,
  Calendar
} from 'lucide-react';
import { toast } from 'sonner';
import { projectId, publicAnonKey } from '../../utils/supabase/info';
import { loadStripe} from '@stripe/stripe-js';
import Stripe from 'stripe';
import { useAuth } from '../../contexts/AuthContext';

interface CreditsProps {
  data: any;
  updateData: (data: any) => void;
  onBack: () => void;
}

interface CreditPackage {
  id: string;
  credits: number;
  price: number;
  popular?: boolean;
  bonus?: number;
}

interface Transaction {
  id: string;
  credits: number;
  amount: number;
  date: string;
  status: 'completed' | 'pending' | 'failed';
  plan?: string;
}

const creditPackages: CreditPackage[] = [
  { id: 'starter', credits: 5, price: 49 },
  { id: 'professional', credits: 10, price: 89, popular: true, bonus: 2 },
  { id: 'enterprise', credits: 25, price: 199, bonus: 5 },
];

export function Credits({ data, updateData, onBack }: CreditsProps) {
  const [credits, setCredits] = useState(data.credits || 0);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [loading, setLoading] = useState(false);
  const [loadingPackageId, setLoadingPackageId] = useState<string | null>(null);
  const [fetchingData, setFetchingData] = useState(true);
  const API_BASE_URL = (import.meta as any).env?.VITE_API_BASE_URL as string;
  const stripePromise = loadStripe((import.meta as any).env?.VITE_STRIPE_PUBLISHABLE_KEY as string);
  const { user } = useAuth();

  useEffect(() => {
    fetchCreditsAndTransactions();
  }, []);

  const fetchCreditsAndTransactions = async () => {
    try {
      setFetchingData(true);
      try {
        const plansResponse = await fetch(
          `${API_BASE_URL}/api/payment/plans`,
          {
            method: 'GET',
            headers: { 'Content-Type': 'application/json' },
            credentials: 'include',
          }
        );

        if (plansResponse.ok) {
          const plansData: any = await plansResponse.json();
          const mappedTransactions: Transaction[] = (plansData?.plans || []).map((p: any) => ({
            id: p.id,
            plan: p.plan,
            credits: typeof p.credits === 'number' ? p.credits : 0,
            amount: typeof p.amount === 'number' ? p.amount / 100 : 0,
            date: p.created_at,
            status: p.status === 'succeeded' ? 'completed' : p.status === 'pending' ? 'pending' : 'failed',
          }));

          if (mappedTransactions.length > 0) {
            const successfulCredits = mappedTransactions
              .filter(t => t.status === 'completed' && t.credits > 0)
              .reduce((sum, t) => sum + t.credits, 0);
            if (successfulCredits >= 0) {
              setCredits(successfulCredits);
              updateData({ ...data, credits: successfulCredits });
            }

            mappedTransactions.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
            setTransactions(mappedTransactions);
          }
        }
      } catch (txErr) {
        console.error('Error fetching plans transactions:', txErr);
      }
    } catch (error) {
      console.error('Error fetching credits:', error);
      setCredits(data.credits || 0);
      setTransactions([]);
    } finally {
      setFetchingData(false);
    }
  };

  const handleCheckout = async (pkg: CreditPackage) => {
    if (!user) {
      alert("Please login first");
      return;
    }
  
    const plan = pkg.id;
    const creditsToAdd = pkg.credits + (pkg.bonus || 0);
    const amountCents = pkg.price * 100;
  
    try {
      setLoading(true);
      setLoadingPackageId(pkg.id);
  
      const createResponse = await fetch(`${API_BASE_URL}/api/payment/create-checkout`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: 'include',
        body: JSON.stringify({
          plan,
          amount: amountCents,
          credits: creditsToAdd,
          successUrl: `${window.location.origin}/dashboard`,
          cancelUrl: `${window.location.origin}/dashboard`,
        }),
      });
  
      if (!createResponse.ok) {
        const err = await createResponse.json().catch(() => ({}));
        throw new Error(err.error || 'Failed to create checkout');
      }
  
      const createData = await createResponse.json();
  
      if (createData?.url) {
        window.location.href = createData.url;
      } else {
        toast.error('Checkout URL not returned');
      }
  
    } catch (e) {
      console.error(e);
      toast.error('Failed to start checkout');
    } finally {
      setLoading(false);
      setLoadingPackageId(null);
    }
  };  

  return (
    <div className="min-h-screen bg-background">
      <div className="border-b border-border bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60 sticky top-0 z-10">
        <div className="container mx-auto px-6 py-4">
          <div className="flex items-center space-x-4">
            <Button variant="ghost" size="sm" onClick={onBack}>
              <ArrowLeft className="w-4 h-4 mr-2" />
              Back
            </Button>
            <div>
              <h1 className="text-2xl">Credits & Billing</h1>
              <p className="text-sm text-muted-foreground">Manage your interview prep call credits</p>
            </div>
          </div>
        </div>
      </div>

      <div className="container mx-auto px-6 py-8 max-w-7xl">
        <Card className="mb-8 border-2 bg-gradient-to-br from-[#FF7900]/5 to-[#07A3D1]/5">
          <CardContent className="p-8">
            <div className="flex items-center justify-between flex-wrap gap-4">
              <div className="flex items-center space-x-4">
                <div className="w-16 h-16 bg-gradient-to-br from-[#FF7900] to-[#07A3D1] rounded-2xl flex items-center justify-center shadow-lg">
                  <Phone className="w-8 h-8 text-white" />
                </div>
                <div>
                  <p className="text-sm text-muted-foreground mb-1">Available Credits</p>
                  {fetchingData ? (
                    <div className="flex items-center space-x-2">
                      <Loader2 className="w-6 h-6 animate-spin text-muted-foreground" />
                      <span className="text-muted-foreground">Loading...</span>
                    </div>
                  ) : (
                    <h2 className="text-4xl bg-gradient-to-r from-[#FF7900] to-[#07A3D1] bg-clip-text text-transparent">
                      {credits} Credits
                    </h2>
                  )}
                  <p className="text-sm text-muted-foreground mt-1">
                    1 credit = 1 interview prep call (30 minutes)
                  </p>
                </div>
              </div>
              <div className="bg-background/50 backdrop-blur rounded-lg p-4 border border-border">
                <div className="flex items-start space-x-2">
                  <Info className="w-4 h-4 text-[#FF7900] mt-0.5" />
                  <div className="text-sm">
                    <p className="text-muted-foreground">
                      Credits are used for AI-powered interview practice sessions
                    </p>
                    <p className="text-muted-foreground mt-1">
                      Never expire • Fully refundable within 30 days
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        <div className="mb-8">
          <h2 className="text-2xl mb-2">Purchase Credits</h2>
          <p className="text-muted-foreground mb-6">Choose a credit package that fits your needs</p>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {creditPackages.map((pkg) => (
              <Card
                key={pkg.id}
                className={`relative ${pkg.popular ? 'border-2 border-[#FF7900] shadow-lg' : ''}`}
              >
                {pkg.popular && (
                  <div className="absolute -top-3 left-1/2 -translate-x-1/2">
                    <Badge className="bg-gradient-to-r from-[#FF7900] to-[#07A3D1] text-white">
                      Most Popular
                    </Badge>
                  </div>
                )}
                <CardHeader className="text-center pb-4">
                  <CardTitle className="capitalize">{pkg.id}</CardTitle>
                  <div className="mt-4">
                    <div className="text-4xl bg-gradient-to-r from-[#FF7900] to-[#07A3D1] bg-clip-text text-transparent">
                      ${pkg.price}
                    </div>
                    <div className="text-sm text-muted-foreground mt-2">
                      {pkg.credits} Credits
                      {pkg.bonus && (
                        <span className="text-green-600"> + {pkg.bonus} Bonus</span>
                      )}
                    </div>
                    {pkg.bonus && (
                      <div className="mt-2">
                        <Badge variant="outline" className="text-green-600 border-green-600">
                          {pkg.bonus} Free Credits
                        </Badge>
                      </div>
                    )}
                  </div>
                </CardHeader>
                <CardContent>
                  <div className="space-y-3 mb-6">
                    <div className="flex items-center space-x-2 text-sm">
                      <CheckCircle className="w-4 h-4 text-green-600" />
                      <span>{pkg.credits + (pkg.bonus || 0)} interview sessions</span>
                    </div>
                    <div className="flex items-center space-x-2 text-sm">
                      <CheckCircle className="w-4 h-4 text-green-600" />
                      <span>AI-powered feedback</span>
                    </div>
                    <div className="flex items-center space-x-2 text-sm">
                      <CheckCircle className="w-4 h-4 text-green-600" />
                      <span>Personalized recommendations</span>
                    </div>
                    <div className="flex items-center space-x-2 text-sm">
                      <CheckCircle className="w-4 h-4 text-green-600" />
                      <span>Never expires</span>
                    </div>
                  </div>
                  <Button
                    className={`w-full ${pkg.popular ? 'bg-gradient-to-r from-[#FF7900] to-[#07A3D1] hover:opacity-90' : ''}`}
                    onClick={() => handleCheckout(pkg)}
                    disabled={loading && loadingPackageId === pkg.id}
                  >
                    {loading && loadingPackageId === pkg.id ? (
                      <>
                        <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                        Processing...
                      </>
                    ) : (
                      <>
                        <CreditCard className="w-4 h-4 mr-2" />
                        Purchase
                      </>
                    )}
                  </Button>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>

        <div>
          <h2 className="text-2xl mb-2">Transaction History</h2>
          <p className="text-muted-foreground mb-6">View all your credit purchases and usage</p>
          <Card>
            <CardContent className="p-0">
              {fetchingData ? (
                <div className="p-8 text-center">
                  <Loader2 className="w-8 h-8 animate-spin mx-auto text-muted-foreground mb-2" />
                  <p className="text-muted-foreground">Loading transactions...</p>
                </div>
              ) : transactions.length === 0 ? (
                <div className="p-8 text-center text-muted-foreground">
                  <DollarSign className="w-12 h-12 mx-auto mb-2 opacity-50" />
                  <p>No transactions yet</p>
                  <p className="text-sm mt-1">Your purchase history will appear here</p>
                </div>
              ) : (
                <div className="divide-y divide-border">
                  {transactions.map((transaction) => (
                    <div
                      key={transaction.id}
                      className="p-4 flex items-center justify-between hover:bg-muted/50 transition-colors"
                    >
                      <div className="flex items-center space-x-4">
                        <div className={`w-10 h-10 rounded-full flex items-center justify-center ${transaction.status === 'completed'
                          ? 'bg-green-100 text-green-600'
                          : transaction.status === 'pending'
                            ? 'bg-yellow-100 text-yellow-600'
                            : 'bg-red-100 text-red-600'
                          }`}>
                          {transaction.status === 'completed' ? (
                            <CheckCircle className="w-5 h-5" />
                          ) : (
                            <Clock className="w-5 h-5" />
                          )}
                        </div>
                        <div>
                          <p className="text-sm">
                            {transaction.credits > 0 ? (transaction.plan ? `${transaction.plan} plan` : 'Credit Purchase') : 'Credit Usage'}
                          </p>
                          <div className="flex items-center space-x-2 text-xs text-muted-foreground mt-0.5">
                            <Calendar className="w-3 h-3" />
                            <span>{new Date(transaction.date).toLocaleDateString()}</span>
                            <span>•</span>
                            <span>
                              {new Date(transaction.date).toLocaleTimeString([], {
                                hour: "2-digit",
                                minute: "2-digit",
                              })}
                            </span>
                          </div>
                        </div>
                      </div>
                      <div className="text-right">
                        <p className={`text-sm ${transaction.credits > 0 ? 'text-green-600' : 'text-red-600'}`}>
                          {transaction.credits > 0 ? '+' : ''}{transaction.credits} credits
                        </p>
                        <p className="text-xs text-muted-foreground mt-0.5">
                          ${transaction.amount.toFixed(2)}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        <Alert className="mt-8 border-[#07A3D1]/20 bg-[#07A3D1]/5">
          <Info className="h-4 w-4 text-[#07A3D1]" />
          <AlertDescription className="text-sm">
            <span className="block mb-2">Need help with credits or billing?</span>
            <span className="block">• Credits never expire and can be used anytime</span>
            <span className="block">• All purchases are secured by Stripe</span>
            <span className="block">• Contact support@myndq.com for refunds or billing questions</span>
          </AlertDescription>
        </Alert>
      </div>
    </div>
  );
}