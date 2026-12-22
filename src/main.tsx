import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter, Routes, Route } from 'react-router';
import './index.css';
import Background from './components/Background';
import SiteFooter from './components/SiteFooter';
import PromptPage from './PromptPage.tsx';
import Login from './pages/Login.tsx';
import SignUp from './pages/SignUp.tsx';
import Gallery from './pages/Gallery.tsx';
import MyProfile from './pages/MyProfile.tsx';
import ForgotPassword from './pages/ForgotPassword.tsx';
import ResetPassword from './pages/ResetPassword.tsx';
import { Contact, NotFound, PrivacyPolicy, TermsOfService } from './pages/Legal.tsx';
import { AuthProvider } from './AuthContext.tsx';
import { GenerationProvider } from './GenerationContext';
import { GalleryProvider } from './GalleryContext';

createRoot(document.getElementById('root')!).render(
	<StrictMode>
		<BrowserRouter>
			<AuthProvider>
				<div className="app-shell">
					<Background />
					<GalleryProvider>
						<GenerationProvider>
							<Routes>
								<Route path="/" element={<PromptPage />}></Route>
								<Route path="/login" element={<Login />}></Route>
								<Route path="/signup" element={<SignUp />}></Route>
								<Route path="/gallery" element={<Gallery />}></Route>
								<Route path="/profile" element={<MyProfile />}></Route>
								<Route path="/forgot-password" element={<ForgotPassword />}></Route>
								<Route path="/reset-password" element={<ResetPassword />}></Route>
								<Route path="/privacy" element={<PrivacyPolicy />}></Route>
								<Route path="/terms" element={<TermsOfService />}></Route>
								<Route path="/contact" element={<Contact />}></Route>
								<Route path="*" element={<NotFound />}></Route>
							</Routes>
						</GenerationProvider>
					</GalleryProvider>
				</div>
				<SiteFooter />
			</AuthProvider>
		</BrowserRouter>
	</StrictMode>,
);
