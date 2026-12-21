export interface AgentRegistrationData {
  name: string;
  username: string;
  phone: string;
  gender: "male" | "female";
  date_of_birth: string;
  business_name: string;
  nature_of_business: string;
  business_address: string;
  state_id: string;
  lga_id: string;
}

export interface AgentDetails {
  id: number;
  name: string;
  username: string;
  email: string;
  phone: string;
  date_of_birth: string;
  role: string[];
  referral_code: string;
  business_name: string;
  nature_of_business: string;
  business_address: string;
  state: string;
  lga: string;
  status: boolean;
}

export interface AgentReferralDetails {
  no_of_referrals: number;
  referral_commission: number;
}

export interface AgentDashboardContent {
  agent_details: AgentDetails;
  referral_details: AgentReferralDetails;
}
