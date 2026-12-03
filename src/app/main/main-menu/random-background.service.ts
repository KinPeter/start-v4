import { computed, Injectable } from '@angular/core';
import { Store } from '../../utils/store';
import { environment } from '../../../environments/environment';
import { HttpClient } from '@angular/common/http';

interface State {
  enabled: boolean;
  imageUrl: string | null;
}

const initialState: State = {
  enabled: false,
  imageUrl: null,
};

interface RandomBackgroundResponse {
  url: string;
}

@Injectable({ providedIn: 'root' })
export class RandomBackgroundService extends Store<State> {
  public imageUrl = computed(() => this.state().imageUrl);
  public enabled = computed(() => this.state().enabled);
  private fetchTimer: ReturnType<typeof setTimeout> | undefined;

  constructor(private http: HttpClient) {
    super(initialState);
    const url = environment.PK_RANDOM_BG_URL;
    this.setState({ enabled: !!url });
    if (url) {
      this.getNewImage();
    }
  }

  public getNewImage(): void {
    const url = environment.PK_RANDOM_BG_URL;
    if (this.state().enabled && url && window.innerWidth > 430) {
      this.http.get<RandomBackgroundResponse>(url).subscribe(res => {
        const imageUrl = `url('${res?.url}')`;
        this.setState({ imageUrl });
      });
      this.setFetchTimer();
    }
  }

  public removeBackground(): void {
    this.setState({ imageUrl: null });
    if (this.fetchTimer) {
      clearInterval(this.fetchTimer);
      this.fetchTimer = undefined;
    }
  }

  private setFetchTimer(): void {
    if (this.fetchTimer) clearInterval(this.fetchTimer);
    this.fetchTimer = setInterval(() => this.getNewImage(), 1000 * 60 * 60);
  }
}
